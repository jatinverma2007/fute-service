"""Authentication and the tenant/role guards every route depends on.

Rules:
  * The caller's organisation and role are loaded from the database, never trusted from the request.
  * Tenant-owned rows are only ever fetched with `WHERE id = :id AND org_id = :caller_org`.
    A row from another organisation therefore returns 404 (we do not confirm it exists).
  * Role failures return 403.
"""
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, Header
from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import settings
from .db import get_db
from .errors import AppError
from .models import User


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except ValueError:
        return False


def create_token(user: User) -> str:
    payload = {"sub": str(user.id), "exp": datetime.now(timezone.utc) + timedelta(minutes=settings.jwt_expiry_minutes)}
    return jwt.encode(payload, settings.jwt_secret, algorithm="HS256")


def get_current_user(authorization: str | None = Header(default=None), db: Session = Depends(get_db)) -> User:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise AppError(401, "NOT_AUTHENTICATED", "Please sign in.")
    token = authorization.split(" ", 1)[1]
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
        user_id = int(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        raise AppError(401, "INVALID_TOKEN", "Your session has expired. Please sign in again.")
    user = db.get(User, user_id)
    if not user or not user.is_active:
        raise AppError(401, "INVALID_TOKEN", "Your session has expired. Please sign in again.")
    return user


def require_role(*roles: str):
    def checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise AppError(403, "FORBIDDEN_ROLE", f"Requires role: {' or '.join(roles)}. You are signed in as {user.role}.")
        return user
    return checker


def get_scoped(db: Session, model, obj_id: int, user: User, label: str = "Resource"):
    """The ONLY way routes load a tenant-owned row by id."""
    obj = db.scalar(select(model).where(model.id == obj_id, model.org_id == user.org_id))
    if obj is None:
        raise AppError(404, "NOT_FOUND", f"{label} not found in your organisation.")
    return obj
