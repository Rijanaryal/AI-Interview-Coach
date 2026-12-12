from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, status

from app.api.deps import CurrentUser, DbSession, auth_rate_limit
from app.core.errors import AppError
from app.core.security import hash_password, verify_password
from app.schemas import PasswordChange, UserResponse, UserUpdate
from app.services.password_reset import revoke_reset_tokens

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=UserResponse)
def read_me(user: CurrentUser):
    return user


@router.patch("/me", response_model=UserResponse)
def update_me(payload: UserUpdate, user: CurrentUser, db: DbSession):
    for field, value in payload.model_dump(exclude_unset=True, exclude_none=True).items():
        setattr(user, field, value)
    db.commit()
    db.refresh(user)
    return user


@router.post(
    "/me/password",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(auth_rate_limit)],
)
def change_password(payload: PasswordChange, user: CurrentUser, db: DbSession) -> None:
    if not verify_password(user.password_hash, payload.current_password):
        raise AppError("Current password is incorrect.", code="invalid_password")
    now = datetime.now(timezone.utc)
    user.password_hash = hash_password(payload.new_password)
    user.password_changed_at = now
    user.password_version += 1
    revoke_reset_tokens(db, user.id, now)
    db.commit()


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def delete_me(user: CurrentUser, db: DbSession) -> None:
    db.delete(user)
    db.commit()
