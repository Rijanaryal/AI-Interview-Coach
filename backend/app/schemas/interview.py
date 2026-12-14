from __future__ import annotations

from datetime import datetime

from pydantic import Field

from app.schemas.common import (
    APIModel,
    Difficulty,
    InputModel,
    InterviewStatusLiteral,
    Title,
    Topic,
)
from app.schemas.question import QuestionDetail


class InterviewCreate(InputModel):
    title: Title
    role: Title | None = None
    topic: Topic | None = None
    difficulty: Difficulty = "medium"
    question_count: int = Field(
        default=0, ge=0, le=10, description="If > 0, AI questions are generated immediately."
    )


class InterviewUpdate(InputModel):
    title: Title | None = None
    role: Title | None = None
    topic: Topic | None = None
    difficulty: Difficulty | None = None
    status: InterviewStatusLiteral | None = None


class InterviewResponse(APIModel):
    id: int
    title: str
    role: str | None
    topic: str | None
    difficulty: str
    status: str
    created_at: datetime
    updated_at: datetime | None = None
    completed_at: datetime | None = None


class InterviewSummary(InterviewResponse):
    question_count: int = 0
    answered_count: int = 0
    evaluated_count: int = 0
    average_score: float | None = None


class InterviewDetail(InterviewSummary):
    questions: list[QuestionDetail] = []


class InterviewList(APIModel):
    items: list[InterviewSummary]
    total: int
    limit: int
    offset: int


class DashboardStats(APIModel):
    total_interviews: int
    completed_interviews: int
    questions_answered: int
    average_score: float | None
    recent_scores: list[int]
