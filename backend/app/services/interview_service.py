"""Interview domain logic: ownership checks, summaries, stats, AI workflows."""

from __future__ import annotations

from datetime import datetime, timezone
from functools import partial

import anyio.from_thread
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.errors import NotFoundError, AppError
from app.models import Answer, Feedback, Interview, InterviewStatus, Question, User
from app.schemas import InterviewDetail, InterviewSummary, QuestionDetail
from app.services.ai_service import get_ai_service


# --- loading ---------------------------------------------------------------

def get_owned_interview(db: Session, user: User, interview_id: int, *, with_tree: bool = False) -> Interview:
    stmt = select(Interview).where(Interview.id == interview_id, Interview.user_id == user.id)
    if with_tree:
        stmt = stmt.options(
            selectinload(Interview.questions)
            .selectinload(Question.answer)
            .selectinload(Answer.feedback)
        )
    interview = db.scalar(stmt)
    if interview is None:
        raise NotFoundError("Interview not found")
    return interview


def get_owned_question(db: Session, user: User, interview_id: int, question_id: int) -> Question:
    stmt = (
        select(Question)
        .join(Interview)
        .where(
            Question.id == question_id,
            Question.interview_id == interview_id,
            Interview.user_id == user.id,
        )
        .options(selectinload(Question.answer).selectinload(Answer.feedback), selectinload(Question.interview))
    )
    question = db.scalar(stmt)
    if question is None:
        raise NotFoundError("Question not found")
    return question


# --- serialisation ---------------------------------------------------------

def question_detail(question: Question) -> QuestionDetail:
    answer = question.answer
    return QuestionDetail.model_validate(
        {
            "id": question.id,
            "interview_id": question.interview_id,
            "content": question.content,
            "order": question.order,
            "created_at": question.created_at,
            "answer": answer,
            "feedback": answer.feedback if answer else None,
        }
    )


def interview_detail(interview: Interview) -> InterviewDetail:
    questions = [question_detail(q) for q in sorted(interview.questions, key=lambda q: (q.order, q.id))]
    scores = [q.feedback.score for q in questions if q.feedback and q.feedback.score is not None]
    base = InterviewSummary.model_validate(interview).model_dump()
    base.update(
        question_count=len(questions),
        answered_count=sum(1 for q in questions if q.answer),
        evaluated_count=sum(1 for q in questions if q.feedback),
        average_score=round(sum(scores) / len(scores), 1) if scores else None,
        questions=questions,
    )
    return InterviewDetail.model_validate(base)


def summarize(db: Session, interviews: list[Interview]) -> list[InterviewSummary]:
    """Attach counts/average score with one aggregate query (no N+1)."""
    if not interviews:
        return []
    ids = [i.id for i in interviews]
    rows = db.execute(
        select(
            Question.interview_id,
            func.count(Question.id),
            func.count(Answer.id),
            func.count(Feedback.id),
            func.avg(Feedback.score),
        )
        .select_from(Question)
        .outerjoin(Answer, Answer.question_id == Question.id)
        .outerjoin(Feedback, Feedback.answer_id == Answer.id)
        .where(Question.interview_id.in_(ids))
        .group_by(Question.interview_id)
    ).all()
    stats = {row[0]: row[1:] for row in rows}

    result = []
    for interview in interviews:
        q, a, e, avg = stats.get(interview.id, (0, 0, 0, None))
        summary = InterviewSummary.model_validate(interview)
        summary.question_count, summary.answered_count, summary.evaluated_count = q, a, e
        summary.average_score = round(float(avg), 1) if avg is not None else None
        result.append(summary)
    return result


def dashboard_stats(db: Session, user: User) -> dict:
    total, completed = db.execute(
        select(
            func.count(Interview.id),
            func.count(Interview.id).filter(Interview.status == InterviewStatus.COMPLETED),
        ).where(Interview.user_id == user.id)
    ).one()

    answered = db.scalar(
        select(func.count(Answer.id))
        .join(Question, Answer.question_id == Question.id)
        .join(Interview, Question.interview_id == Interview.id)
        .where(Interview.user_id == user.id)
    ) or 0

    scored = (
        select(Feedback.score)
        .join(Answer, Feedback.answer_id == Answer.id)
        .join(Question, Answer.question_id == Question.id)
        .join(Interview, Question.interview_id == Interview.id)
        .where(Interview.user_id == user.id, Feedback.score.is_not(None))
    )
    average = db.scalar(select(func.avg(scored.subquery().c.score)))
    recent = list(reversed(db.scalars(scored.order_by(Feedback.updated_at.desc(), Feedback.id.desc()).limit(12)).all()))

    return {
        "total_interviews": total,
        "completed_interviews": completed,
        "questions_answered": answered,
        "average_score": round(float(average), 1) if average is not None else None,
        "recent_scores": recent,
    }


# --- mutations -------------------------------------------------------------

def set_status(interview: Interview, status: str) -> None:
    if status == interview.status:
        return
    interview.status = status
    interview.completed_at = datetime.now(timezone.utc) if status == InterviewStatus.COMPLETED else None


def mark_started(interview: Interview) -> None:
    if interview.status == InterviewStatus.PENDING:
        set_status(interview, InterviewStatus.IN_PROGRESS)


def next_order(db: Session, interview_id: int) -> int:
    current = db.scalar(select(func.max(Question.order)).where(Question.interview_id == interview_id))
    return (current or 0) + 1


def renumber_questions(db: Session, interview_id: int) -> None:
    questions = db.scalars(
        select(Question).where(Question.interview_id == interview_id).order_by(Question.order, Question.id)
    ).all()
    for index, question in enumerate(questions, start=1):
        question.order = index


def generate_questions(
    db: Session,
    interview: Interview,
    *,
    count: int,
    role: str | None = None,
    topic: str | None = None,
    difficulty: str | None = None,
) -> list[Question]:
    """Call the AI (outside any DB transaction) and append the questions."""
    role = role or interview.role or interview.title
    topic = topic if topic is not None else interview.topic
    difficulty = difficulty or interview.difficulty or "medium"
    interview_id = interview.id

    # Release the pooled connection while waiting on the (slow) AI call.
    db.commit()
    generated = anyio.from_thread.run(
        partial(get_ai_service().generate_questions, role=role, topic=topic, count=count, difficulty=difficulty)
    )
    if not generated:
        raise AppError("The AI did not return any questions. Please try again.", code="ai_empty")

    start = next_order(db, interview_id)
    questions = [
        Question(interview_id=interview_id, content=item.content, order=start + index)
        for index, item in enumerate(generated)
    ]
    db.add_all(questions)
    return questions


def evaluate_answer(db: Session, question: Question) -> Feedback:
    answer = question.answer
    if answer is None:
        raise AppError("Save an answer before requesting feedback.", code="answer_required")

    interview = question.interview
    payload = {
        "question": question.content,
        "answer": answer.content,
        "role": interview.role or interview.title,
    }
    db.commit()
    result = anyio.from_thread.run(partial(get_ai_service().evaluate_answer, **payload))

    feedback = answer.feedback or Feedback(answer_id=answer.id)
    feedback.content = result.content
    feedback.score = result.score
    feedback.strengths = result.strengths
    feedback.improvements = result.improvements
    if answer.feedback is None:
        db.add(feedback)
        answer.feedback = feedback
    return feedback
