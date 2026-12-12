from __future__ import annotations

import logging
import secrets
from datetime import datetime, timedelta, timezone
from urllib.parse import quote

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.errors import AppError
from app.core.security import hash_password, hash_reset_token
from app.models import PasswordResetToken, User
from app.services.email import send_password_reset_email

logger = logging.getLogger(__name__)

GENERIC_RESET_MESSAGE = "If an account exists for that email, a password reset link has been sent."
INVALID_RESET_MESSAGE = "This reset link is invalid or has expired."


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _aware(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


def revoke_reset_tokens(db: Session, user_id: int, when: datetime | None = None) -> None:
    db.execute(
        update(PasswordResetToken)
        .where(PasswordResetToken.user_id == user_id, PasswordResetToken.used_at.is_(None))
        .values(used_at=when or _now())
    )


def request_password_reset(db: Session, email: str) -> str | None:
    """Create a reset token for an active account. Returns the raw token, or None."""
    user = db.scalar(select(User).where(func.lower(User.email) == email))
    if user is None or not user.is_active:
        return None

    now = _now()
    revoke_reset_tokens(db, user.id, now)
    raw_token = secrets.token_urlsafe(32)
    db.add(
        PasswordResetToken(
            user_id=user.id,
            token_hash=hash_reset_token(raw_token),
            expires_at=now + timedelta(minutes=settings.PASSWORD_RESET_EXPIRE_MINUTES),
        )
    )
    db.commit()

    reset_url = f"{settings.FRONTEND_URL}/reset-password?token={quote(raw_token)}"
    sent = send_password_reset_email(user.email, reset_url, settings.PASSWORD_RESET_EXPIRE_MINUTES)
    if not sent and not settings.is_production:
        logger.info("Password reset link for user %s: %s", user.id, reset_url)
    elif not sent:
        logger.warning("Password reset requested for user %s, but email delivery is not configured", user.id)
    return raw_token


def reset_password(db: Session, token: str, new_password: str) -> None:
    token_hash = hash_reset_token(token)
    record = db.scalar(select(PasswordResetToken).where(PasswordResetToken.token_hash == token_hash))
    now = _now()
    if (
        record is None
        or record.used_at is not None
        or _aware(record.expires_at) <= now
    ):
        raise AppError(INVALID_RESET_MESSAGE, code="invalid_reset_token")

    user = db.get(User, record.user_id)
    if user is None or not user.is_active:
        raise AppError(INVALID_RESET_MESSAGE, code="invalid_reset_token")

    user.password_hash = hash_password(new_password)
    user.password_changed_at = now
    user.password_version += 1
    record.used_at = now
    revoke_reset_tokens(db, user.id, now)
    db.commit()
    logger.info("Password reset completed", extra={"user_id": user.id})
