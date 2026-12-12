from __future__ import annotations

from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.errors import AuthError
from app.core.rate_limit import client_ip, limiter
from app.core.security import decode_access_token
from app.models import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_PREFIX}/auth/login", auto_error=False)

DbSession = Annotated[Session, Depends(get_db)]


def get_current_user(db: DbSession, token: Annotated[str | None, Depends(oauth2_scheme)]) -> User:
    if not token:
        raise AuthError("Not authenticated")
    claims = decode_access_token(token)
    if claims is None:
        raise AuthError("Your session has expired. Please log in again.", code="invalid_token")
    user = db.get(User, claims.user_id)
    if user is None or not user.is_active:
        raise AuthError("Your session has expired. Please log in again.", code="invalid_token")
    if claims.password_version != user.password_version:
        raise AuthError("Your session has expired. Please log in again.", code="invalid_token")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def auth_rate_limit(request: Request) -> None:
    limiter.hit(f"auth:{client_ip(request)}", settings.RATE_LIMIT_AUTH_PER_MINUTE)


def ai_rate_limit(user: CurrentUser) -> None:
    limiter.hit(f"ai:{user.id}", settings.RATE_LIMIT_AI_PER_MINUTE)
