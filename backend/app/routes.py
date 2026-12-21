"""HTTP API. Every route resolves the caller via get_current_user and loads rows via get_scoped
(or an explicit org_id filter), so organisation isolation is enforced server-side everywhere."""
from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends, File, Query, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from . import ai, workflow
from .db import get_db
from .documents import create_version
from .errors import AppError
from .models import (AIComparison, ApprovalDecision, DetectedChange, DocumentVersion, Notification,
                     Project, User)
from .security import create_token, get_current_user, get_scoped, require_role, verify_password

router = APIRouter(prefix="/api")

ALL = ("designer", "reviewer", "marketing")
CAN_COMPARE = ("designer", "reviewer")


# ---------- serializers ----------
def ser_user(u: User):
    return {"id": u.id, "email": u.email, "full_name": u.full_name, "role": u.role, "department": u.department,
            "org": {"id": u.org.id, "slug": u.org.slug, "name": u.org.name, "branding": u.org.branding,
                    "settings": u.org.settings}}


def ser_version(v: DocumentVersion, content=False):
    d = {"id": v.id, "project_id": v.project_id, "version_number": v.version_number,
         "original_filename": v.original_filename, "mime_type": v.mime_type, "size_bytes": v.size_bytes,
         "uploaded_by": v.uploader.full_name if v.uploader else None, "uploaded_at": v.uploaded_at}
    if content:
        d["content_text"] = v.content_text
    return d


def ser_decision(d: ApprovalDecision):
    return {"id": d.id, "decision": d.decision, "comment": d.comment, "reviewer": d.reviewer.full_name,
            "created_at": d.created_at}


def ser_change(c: DetectedChange, history=False):
    d = {"id": c.id, "project_id": c.project_id, "project_name": c.project.name if c.project else None,
         "comparison_id": c.comparison_id, "field_name": c.field_name, "old_value": c.old_value,
         "new_value": c.new_value, "evidence_old": c.evidence_old, "evidence_new": c.evidence_new,
         "affected_departments": c.affected_departments, "suggested_action": c.suggested_action,
         "impact_type": c.impact_type, "confidence": c.confidence, "is_uncertain": c.is_uncertain,
         "uncertainty_reason": c.uncertainty_reason, "evidence_verified": c.evidence_verified,
         "status": c.status, "decided_at": c.decided_at, "created_at": c.created_at}
    if history:
        d["decisions"] = [ser_decision(x) for x in c.decisions]
    elif c.decisions:
        d["last_decision"] = ser_decision(c.decisions[-1])
    return d


def ser_comparison(c: AIComparison, db: Session, user: User):
    changes = db.scalars(select(DetectedChange).where(DetectedChange.comparison_id == c.id,
                                                      DetectedChange.org_id == user.org_id)
                         .order_by(DetectedChange.id)).all()
    if user.role == "marketing":
        changes = [x for x in changes if x.status == "approved"]
    return {"id": c.id, "project_id": c.project_id, "status": c.status, "model": c.model,
            "base_version": c.base_version.version_number, "target_version": c.target_version.version_number,
            "base_version_id": c.base_version_id, "target_version_id": c.target_version_id,
            "error_code": c.error_code, "error_message": c.error_message, "attempt_count": c.attempt_count,
            "input_tokens": c.input_tokens, "output_tokens": c.output_tokens, "latency_ms": c.latency_ms,
            "created_at": c.created_at, "completed_at": c.completed_at,
            "changes": [ser_change(x) for x in changes]}


# ---------- auth ----------
class LoginIn(BaseModel):
    email: str = Field(min_length=3, max_length=200)
    password: str = Field(min_length=1, max_length=200)


@router.post("/auth/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(func.lower(User.email) == body.email.strip().lower()))
    if not user or not user.is_active or not verify_password(body.password, user.password_hash):
        raise AppError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.")
    return {"access_token": create_token(user), "token_type": "bearer", "user": ser_user(user)}


@router.get("/auth/me")
def me(user: User = Depends(get_current_user)):
    return ser_user(user)


# ---------- organisation settings ----------
class SettingsIn(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    accent_hex: str | None = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")
    monogram: str | None = Field(default=None, min_length=1, max_length=2)
    tagline: str | None = Field(default=None, max_length=120)
    require_comment_on_reject: bool | None = None
    ai_daily_limit: int | None = Field(default=None, ge=1, le=1000)


@router.get("/org")
def get_org(user: User = Depends(get_current_user)):
    return ser_user(user)["org"]


@router.patch("/org/settings")
def update_org(body: SettingsIn, user: User = Depends(require_role("reviewer")), db: Session = Depends(get_db)):
    org = user.org
    branding, conf = dict(org.branding or {}), dict(org.settings or {})
    if body.name is not None:
        org.name = body.name
    for k in ("accent_hex", "monogram", "tagline"):
        if getattr(body, k) is not None:
            branding[k] = getattr(body, k)
    for k in ("require_comment_on_reject", "ai_daily_limit"):
        if getattr(body, k) is not None:
            conf[k] = getattr(body, k)
    org.branding, org.settings = branding, conf
    db.commit()
    return ser_user(user)["org"]


# ---------- dashboard ----------
@router.get("/dashboard")
def dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    org = user.org_id

    def count(stmt):
        return db.scalar(stmt) or 0

    stats = {
        "projects": count(select(func.count(Project.id)).where(Project.org_id == org)),
        "pending": 0 if user.role == "marketing" else count(select(func.count(DetectedChange.id)).where(
            DetectedChange.org_id == org, DetectedChange.status == "pending")),
        "approved": count(select(func.count(DetectedChange.id)).where(
            DetectedChange.org_id == org, DetectedChange.status == "approved")),
        "unread": count(select(func.count(Notification.id)).where(
            Notification.user_id == user.id, Notification.is_read.is_(False))),
    }
    dq = select(ApprovalDecision).where(ApprovalDecision.org_id == org)
    if user.role == "marketing":  # marketing only ever sees approved outcomes, never rejections or their reasons
        dq = dq.where(ApprovalDecision.decision == "approved")
    decisions = db.scalars(dq.order_by(ApprovalDecision.id.desc()).limit(6)).all()
    uploads = db.scalars(select(DocumentVersion).where(DocumentVersion.org_id == org)
                         .order_by(DocumentVersion.id.desc()).limit(6)).all()
    activity = [{"kind": "decision", "at": d.created_at, "text": f"{d.reviewer.full_name} {d.decision} "
                 f"“{db.get(DetectedChange, d.change_id).field_name}”", "comment": d.comment} for d in decisions]
    activity += [{"kind": "upload", "at": v.uploaded_at, "text": f"{v.uploader.full_name} uploaded "
                  f"v{v.version_number} of {db.get(Project, v.project_id).name}", "comment": v.original_filename}
                 for v in uploads]
    activity.sort(key=lambda a: a["at"], reverse=True)
    return {"stats": stats, "activity": activity[:8]}


# ---------- projects & versions ----------
@router.get("/projects")
def list_projects(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    projects = db.scalars(select(Project).where(Project.org_id == user.org_id).order_by(Project.code)).all()
    out = []
    for p in projects:
        latest = db.scalar(select(DocumentVersion).where(DocumentVersion.project_id == p.id)
                           .order_by(DocumentVersion.version_number.desc()).limit(1))
        pending = db.scalar(select(func.count(DetectedChange.id)).where(
            DetectedChange.project_id == p.id, DetectedChange.status == "pending")) or 0
        out.append({"id": p.id, "code": p.code, "name": p.name, "description": p.description,
                    "latest_version": latest.version_number if latest else None,
                    "updated_at": latest.uploaded_at if latest else p.created_at,
                    "pending_count": 0 if user.role == "marketing" else pending})
    return out


@router.get("/projects/{project_id}")
def get_project(project_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = get_scoped(db, Project, project_id, user, "Project")
    approved = db.scalars(select(DetectedChange).where(
        DetectedChange.project_id == p.id, DetectedChange.org_id == user.org_id,
        DetectedChange.status == "approved").order_by(DetectedChange.decided_at)).all()
    current = {}
    for c in approved:  # latest approved value per field wins
        current[c.field_name.strip().lower()] = {"field": c.field_name, "value": c.new_value,
                                                 "approved_at": c.decided_at, "change_id": c.id}
    return {"id": p.id, "code": p.code, "name": p.name, "description": p.description,
            "current_values": list(current.values())}


@router.get("/projects/{project_id}/versions")
def list_versions(project_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = get_scoped(db, Project, project_id, user, "Project")
    vs = db.scalars(select(DocumentVersion).where(DocumentVersion.project_id == p.id,
                                                  DocumentVersion.org_id == user.org_id)
                    .order_by(DocumentVersion.version_number.desc())).all()
    return [ser_version(v) for v in vs]


@router.post("/projects/{project_id}/versions", status_code=201)
async def upload_version(project_id: int, file: UploadFile = File(...),
                         user: User = Depends(require_role("designer")), db: Session = Depends(get_db)):
    p = get_scoped(db, Project, project_id, user, "Project")
    max_kb = int((user.org.settings or {}).get("max_upload_kb", 2048))
    data = await file.read(max_kb * 1024 + 1)
    return ser_version(create_version(db, p, user, file.filename or "upload", data, max_kb))


@router.get("/versions/{version_id}")
def get_version(version_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return ser_version(get_scoped(db, DocumentVersion, version_id, user, "Version"), content=True)


# ---------- comparisons ----------
class CompareIn(BaseModel):
    base_version_id: int
    target_version_id: int


@router.post("/projects/{project_id}/comparisons")
def compare(project_id: int, body: CompareIn, user: User = Depends(require_role(*CAN_COMPARE)),
            db: Session = Depends(get_db), client: ai.AIClient = Depends(ai.get_ai_client)):
    p = get_scoped(db, Project, project_id, user, "Project")
    base = get_scoped(db, DocumentVersion, body.base_version_id, user, "Version")
    target = get_scoped(db, DocumentVersion, body.target_version_id, user, "Version")
    c = ai.start_comparison(db, user, p.id, base, target, client)
    return ser_comparison(c, db, user)


@router.get("/projects/{project_id}/comparisons")
def list_comparisons(project_id: int, user: User = Depends(require_role(*CAN_COMPARE)),
                     db: Session = Depends(get_db)):
    p = get_scoped(db, Project, project_id, user, "Project")
    cs = db.scalars(select(AIComparison).where(AIComparison.project_id == p.id,
                                               AIComparison.org_id == user.org_id)
                    .order_by(AIComparison.id.desc())).all()
    out = []
    for c in cs:
        d = ser_comparison(c, db, user)
        d["change_count"] = len(d.pop("changes"))
        out.append(d)
    return out


@router.get("/comparisons/{comparison_id}")
def get_comparison(comparison_id: int, user: User = Depends(require_role(*CAN_COMPARE)),
                   db: Session = Depends(get_db)):
    return ser_comparison(get_scoped(db, AIComparison, comparison_id, user, "Comparison"), db, user)


@router.post("/comparisons/{comparison_id}/retry")
def retry_comparison(comparison_id: int, user: User = Depends(require_role(*CAN_COMPARE)),
                     db: Session = Depends(get_db), client: ai.AIClient = Depends(ai.get_ai_client)):
    c = get_scoped(db, AIComparison, comparison_id, user, "Comparison")
    if c.status == "completed":
        raise AppError(409, "ALREADY_COMPLETED", "This comparison has already completed.")
    return ser_comparison(ai.run_comparison(db, c, client), db, user)


# ---------- changes & decisions ----------
StatusFilter = Literal["pending", "approved", "rejected", "all"]


@router.get("/changes")
def list_changes(status: StatusFilter = "pending", project_id: int | None = None,
                 uncertain_only: bool = False, user: User = Depends(get_current_user),
                 db: Session = Depends(get_db)):
    if user.role == "marketing":
        status = "approved"  # marketing only ever sees approved changes, whatever it asks for
    q = select(DetectedChange).where(DetectedChange.org_id == user.org_id)
    if status != "all":
        q = q.where(DetectedChange.status == status)
    if project_id is not None:
        q = q.where(DetectedChange.project_id == project_id)
    if uncertain_only:
        q = q.where(DetectedChange.is_uncertain.is_(True))
    return [ser_change(c) for c in db.scalars(q.order_by(DetectedChange.id.desc())).all()]


@router.get("/changes/{change_id}")
def get_change(change_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    c = get_scoped(db, DetectedChange, change_id, user, "Change")
    if user.role == "marketing" and c.status != "approved":
        raise AppError(404, "NOT_FOUND", "Change not found in your organisation.")
    return ser_change(c, history=True)


class DecisionIn(BaseModel):
    decision: Literal["approved", "rejected"]
    comment: str = Field(default="", max_length=1000)


@router.post("/changes/{change_id}/decision")
def decide(change_id: int, body: DecisionIn, user: User = Depends(require_role("reviewer")),
           db: Session = Depends(get_db)):
    c = get_scoped(db, DetectedChange, change_id, user, "Change")
    return ser_change(workflow.decide(db, c, user, body.decision, body.comment), history=True)


@router.get("/feed/approved")
def approved_feed(project_id: int | None = None, user: User = Depends(get_current_user),
                  db: Session = Depends(get_db)):
    q = select(DetectedChange).where(DetectedChange.org_id == user.org_id, DetectedChange.status == "approved")
    if project_id is not None:
        q = q.where(DetectedChange.project_id == project_id)
    return [ser_change(c) for c in db.scalars(q.order_by(DetectedChange.decided_at.desc())).all()]


# ---------- notifications ----------
@router.get("/notifications")
def list_notifications(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    ns = db.scalars(select(Notification).where(Notification.user_id == user.id, Notification.org_id == user.org_id)
                    .order_by(Notification.id.desc()).limit(100)).all()
    return {"unread": sum(1 for n in ns if not n.is_read),
            "items": [{"id": n.id, "title": n.title, "body": n.body, "department": n.department,
                       "change_id": n.change_id, "is_read": n.is_read, "created_at": n.created_at} for n in ns]}


@router.post("/notifications/{notification_id}/read", status_code=204)
def read_notification(notification_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    n = db.scalar(select(Notification).where(Notification.id == notification_id, Notification.user_id == user.id))
    if n is None:
        raise AppError(404, "NOT_FOUND", "Notification not found.")
    n.is_read, n.read_at = True, datetime.now(timezone.utc)
    db.commit()


@router.post("/notifications/read-all")
def read_all(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    r = db.execute(update(Notification).where(Notification.user_id == user.id, Notification.is_read.is_(False))
                   .values(is_read=True, read_at=datetime.now(timezone.utc)))
    db.commit()
    return {"updated": r.rowcount}
