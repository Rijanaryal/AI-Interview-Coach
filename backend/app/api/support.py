from typing import Literal

from fastapi import APIRouter, Depends, Request, status
from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.api.deps import DbSession
from app.core.rate_limit import client_ip, limiter
from app.models import SupportMessage

router = APIRouter(tags=["support"])


class Submission(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    kind: Literal["feedback", "report"]
    message: str = Field(min_length=5, max_length=3000, pattern=r"^[^\x00]+$")
    email: EmailStr | None = Field(default=None, max_length=254)


def support_limit(request: Request) -> None:
    limiter.hit(f"support:{client_ip(request)}", 5)


@router.post("/support", status_code=status.HTTP_201_CREATED, dependencies=[Depends(support_limit)])
def submit(payload: Submission, db: DbSession) -> dict[str, str]:
    submission = SupportMessage(**payload.model_dump())
    db.add(submission)
    db.commit()
    return {"reference": submission.reference}
