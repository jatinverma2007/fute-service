"""Approval state machine and department alerts.

pending -> approved | rejected. Terminal states never change. The transition is a single
conditional UPDATE, so two concurrent approvals cannot both succeed.
"""
from datetime import datetime, timezone

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from .errors import AppError
from .models import ApprovalDecision, DetectedChange, Notification, Organisation, Project, User

DECISIONS = {"approved", "rejected"}


def decide(db: Session, change: DetectedChange, reviewer: User, decision: str, comment: str) -> DetectedChange:
    if decision not in DECISIONS:
        raise AppError(422, "INVALID_DECISION", "Decision must be 'approved' or 'rejected'.")
    comment = (comment or "").strip()
    if len(comment) > 1000:
        raise AppError(422, "COMMENT_TOO_LONG", "Comments are limited to 1,000 characters.")
    org: Organisation = reviewer.org
    if decision == "rejected" and (org.settings or {}).get("require_comment_on_reject") and not comment:
        raise AppError(422, "COMMENT_REQUIRED", "A comment is required when rejecting a change.")

    now = datetime.now(timezone.utc)
    result = db.execute(
        update(DetectedChange)
        .where(DetectedChange.id == change.id, DetectedChange.org_id == reviewer.org_id,
               DetectedChange.status == "pending")
        .values(status=decision, decided_at=now)
    )
    if result.rowcount != 1:
        db.rollback()
        raise AppError(409, "ALREADY_DECIDED", "This change has already been decided.")

    db.add(ApprovalDecision(org_id=reviewer.org_id, change_id=change.id, reviewer_id=reviewer.id,
                            decision=decision, comment=comment))
    if decision == "approved":
        notify_departments(db, change, reviewer)
    db.commit()
    db.refresh(change)
    return change


def notify_departments(db: Session, change: DetectedChange, reviewer: User) -> int:
    project = db.get(Project, change.project_id)
    recipients = db.scalars(select(User).where(
        User.org_id == change.org_id, User.is_active.is_(True),
        User.department.in_(change.affected_departments or []))).all()
    title = f"Approved: {change.field_name} → {change.new_value}"
    body = f"{project.name}: {change.old_value} → {change.new_value}. Suggested action: {change.suggested_action}"
    for u in recipients:
        db.add(Notification(org_id=change.org_id, user_id=u.id, department=u.department,
                            change_id=change.id, title=title[:255], body=body))
    return len(recipients)
