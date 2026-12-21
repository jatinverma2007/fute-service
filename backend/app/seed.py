"""Idempotent seeding from backend/config/organisations.json. Running it twice changes nothing.
Organisations are data, not code: onboarding a new client never copies the codebase."""
import json
import logging

from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import settings
from .models import Organisation, Project, User
from .security import hash_password

log = logging.getLogger("change_desk.seed")


def upsert_org(db: Session, spec: dict, password: str) -> Organisation:
    org = db.scalar(select(Organisation).where(Organisation.slug == spec["slug"]))
    if org is None:
        org = Organisation(slug=spec["slug"], name=spec["name"], branding=spec.get("branding", {}),
                           settings=spec.get("settings", {}))
        db.add(org)
        db.flush()
        log.info("onboarded organisation %s", spec["slug"])
    for p in spec.get("projects", []):
        if not db.scalar(select(Project).where(Project.org_id == org.id, Project.code == p["code"])):
            db.add(Project(org_id=org.id, code=p["code"], name=p["name"], description=p.get("description", "")))
    for u in spec.get("users", []):
        if not db.scalar(select(User).where(User.email == u["email"])):
            if not password:
                log.warning("SEED_DEMO_PASSWORD not set; skipping user %s", u["email"])
                continue
            db.add(User(org_id=org.id, email=u["email"], full_name=u["full_name"], role=u["role"],
                        department=u["department"], password_hash=hash_password(password)))
    return org


def seed(db: Session, config_path: str | None = None, password: str | None = None):
    with open(config_path or settings.org_config_path) as f:
        conf = json.load(f)
    for spec in conf["organisations"]:
        upsert_org(db, spec, settings.seed_demo_password if password is None else password)
    db.commit()
