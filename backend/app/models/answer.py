from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.feedback import Feedback
    from app.models.question import Question


class Answer(TimestampMixin, Base):
    __tablename__ = "answers"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    question_id: Mapped[int] = mapped_column(
        ForeignKey("questions.id", ondelete="CASCADE"), unique=True, index=True
    )
    content: Mapped[str] = mapped_column(Text)

    question: Mapped["Question"] = relationship(back_populates="answer")
    feedback: Mapped["Feedback | None"] = relationship(
        back_populates="answer",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
