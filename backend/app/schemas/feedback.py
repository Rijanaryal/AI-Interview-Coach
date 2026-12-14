from __future__ import annotations

from datetime import datetime

from app.schemas.common import APIModel


class FeedbackResponse(APIModel):
    id: int
    answer_id: int
    content: str
    score: int | None
    strengths: str | None
    improvements: str | None
    created_at: datetime
    updated_at: datetime | None = None
