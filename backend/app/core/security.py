from __future__ import annotations

import hashlib
import hmac
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError

from app.core.config import settings

_hasher = PasswordHasher()

# Pre-computed hash used to keep login timing constant when the email is unknown.
_DUMMY_HASH = _hasher.hash("timing-safety-dummy-password")


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password_hash: str | None, password: str) -> bool:
    try:
        return _hasher.verify(password_hash or _DUMMY_HASH, password) and password_hash is not None
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def needs_rehash(password_hash: str) -> bool:
    try:
        return _hasher.check_needs_rehash(password_hash)
    except InvalidHashError:
        return False


def create_access_token(
    subject: str | int,
    expires_delta: timedelta | None = None,
    password_version: int = 0,
) -> tuple[str, int]:
    """Return (token, expires_in_seconds)."""
    lifetime = expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(subject),
        "iat": now,
        "nbf": now,
        "exp": now + lifetime,
        "iss": settings.JWT_ISSUER,
        "type": "access",
        "pv": password_version,
    }
    token = jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return token, int(lifetime.total_seconds())


@dataclass(frozen=True)
class AccessTokenClaims:
    user_id: int
    issued_at: datetime
    password_version: int


def decode_access_token(token: str) -> AccessTokenClaims | None:
    """Return claims from a valid access token, else None."""
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM],
            issuer=settings.JWT_ISSUER,
            options={"require": ["exp", "sub", "iat"]},
        )
    except jwt.PyJWTError:
        return None
    if payload.get("type") != "access":
        return None
    try:
        user_id = int(payload["sub"])
        issued = payload["iat"]
        if isinstance(issued, datetime):
            issued_at = issued if issued.tzinfo else issued.replace(tzinfo=timezone.utc)
        else:
            issued_at = datetime.fromtimestamp(int(issued), tz=timezone.utc)
        password_version = int(payload.get("pv", 0))
    except (TypeError, ValueError, OSError, OverflowError):
        return None
    return AccessTokenClaims(user_id=user_id, issued_at=issued_at, password_version=password_version)


def hash_reset_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def reset_token_matches(token: str, token_hash: str) -> bool:
    return hmac.compare_digest(hash_reset_token(token), token_hash)
