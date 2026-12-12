from __future__ import annotations

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, StringConstraints

Difficulty = Literal["easy", "medium", "hard"]
InterviewStatusLiteral = Literal["pending", "in_progress", "completed"]


def _text(min_length: int, max_length: int):
    return Annotated[
        str,
        StringConstraints(strip_whitespace=True, min_length=min_length, max_length=max_length),
    ]


Name = _text(1, 100)
Title = _text(1, 200)
Topic = _text(1, 300)
QuestionText = _text(5, 2000)
AnswerText = _text(1, 8000)


class APIModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class InputModel(BaseModel):
    model_config = ConfigDict(extra="forbid")
