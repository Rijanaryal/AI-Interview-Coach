from __future__ import annotations

from datetime import datetime

from app.schemas.common import AnswerText, APIModel, InputModel


class AnswerUpsert(InputModel):
    content: AnswerText


class AnswerResponse(APIModel):
    id: int
    question_id: int
    content: str
    created_at: datetime
    updated_at: datetime | None = None
