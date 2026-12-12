from __future__ import annotations

from datetime import datetime

from pydantic import Field

from app.schemas.answer import AnswerResponse
from app.schemas.common import APIModel, Difficulty, InputModel, QuestionText, Title, Topic
from app.schemas.feedback import FeedbackResponse


class QuestionCreate(InputModel):
    content: QuestionText
    order: int | None = Field(default=None, ge=1)


class QuestionGenerateRequest(InputModel):
    role: Title | None = None
    topic: Topic | None = None
    count: int = Field(default=5, ge=1, le=10)
    difficulty: Difficulty | None = None


class QuestionUpdate(InputModel):
    content: QuestionText | None = None
    order: int | None = Field(default=None, ge=1)


class QuestionResponse(APIModel):
    id: int
    interview_id: int
    content: str
    order: int
    created_at: datetime | None = None


class QuestionDetail(QuestionResponse):
    answer: AnswerResponse | None = None
    feedback: FeedbackResponse | None = None
