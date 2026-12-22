from __future__ import annotations

import logging
from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.api.deps import DbSession, auth_rate_limit
from app.core.config import settings
from app.core.errors import AuthError, ConflictError
from app.core.security import create_access_token, hash_password, needs_rehash, verify_password
from app.models import User
from app.schemas import (
    AuthResponse,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    MessageResponse,
    ResetPasswordRequest,
    UserCreate,
    UserResponse,
)
from app.services.password_reset import GENERIC_RESET_MESSAGE, request_password_reset, reset_password

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"], dependencies=[Depends(auth_rate_limit)])


def _auth_response(user: User) -> AuthResponse:
    token, expires_in = create_access_token(user.id, password_version=user.password_version)
    return AuthResponse(
        access_token=token, expires_in=expires_in, user=UserResponse.model_validate(user)
    )


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate, db: DbSession) -> UserResponse:
    exists = db.scalar(select(User.id).where(func.lower(User.email) == payload.email))
    if exists:
        raise ConflictError("An account with this email already exists.", code="email_taken")

    user = User(name=payload.name, email=payload.email, password_hash=hash_password(payload.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ConflictError("An account with this email already exists.", code="email_taken")
    db.refresh(user)
    logger.info("User registered", extra={"user_id": user.id})
    return UserResponse.model_validate(user)


@router.post("/login", response_model=AuthResponse)
def login(form: Annotated[OAuth2PasswordRequestForm, Depends()], db: DbSession) -> AuthResponse:
    email = form.username.strip().lower()
    user = db.scalar(select(User).where(func.lower(User.email) == email))

    if not verify_password(user.password_hash if user else None, form.password) or not user:
        raise AuthError("Incorrect email or password.", code="invalid_credentials")
    if not user.is_active:
        raise AuthError("This account is disabled.", code="account_disabled")

    if needs_rehash(user.password_hash):
        user.password_hash = hash_password(form.password)
        db.commit()
    return _auth_response(user)


@router.post("/forgot-password", response_model=ForgotPasswordResponse)
def forgot_password(payload: ForgotPasswordRequest, db: DbSession) -> ForgotPasswordResponse:
    reset_token = request_password_reset(db, payload.email)
    # The raw token is returned only outside production so local development
    # can finish a reset when SMTP is not configured. Production never exposes it.
    exposed = reset_token if reset_token and not settings.is_production else None
    return ForgotPasswordResponse(message=GENERIC_RESET_MESSAGE, reset_token=exposed)


@router.post("/reset-password", response_model=MessageResponse)
def reset_password_route(payload: ResetPasswordRequest, db: DbSession) -> MessageResponse:
    reset_password(db, payload.token, payload.new_password)
    return MessageResponse(message="Your password has been updated. You can log in with the new password.")
