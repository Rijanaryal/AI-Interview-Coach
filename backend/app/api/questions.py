from __future__ import annotations

from fastapi import APIRouter, Depends, status

from app.api.deps import CurrentUser, DbSession, ai_rate_limit
from app.models import Answer, Question
from app.schemas import (
    AnswerUpsert,
    QuestionCreate,
    QuestionDetail,
    QuestionGenerateRequest,
    QuestionUpdate,
)
from app.services import interview_service as svc

router = APIRouter(prefix="/interviews/{interview_id}/questions", tags=["questions"])


@router.post("", response_model=QuestionDetail, status_code=status.HTTP_201_CREATED)
def create_question(interview_id: int, payload: QuestionCreate, user: CurrentUser, db: DbSession):
    interview = svc.get_owned_interview(db, user, interview_id)
    question = Question(
        interview_id=interview.id,
        content=payload.content,
        order=payload.order or svc.next_order(db, interview.id),
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    return svc.question_detail(question)


@router.post(
    "/generate",
    response_model=list[QuestionDetail],
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(ai_rate_limit)],
)
def generate_questions(
    interview_id: int, payload: QuestionGenerateRequest, user: CurrentUser, db: DbSession
):
    interview = svc.get_owned_interview(db, user, interview_id)
    questions = svc.generate_questions(
        db,
        interview,
        count=payload.count,
        role=payload.role,
        topic=payload.topic,
        difficulty=payload.difficulty,
    )
    svc.mark_started(interview)
    db.commit()
    return [svc.question_detail(q) for q in questions]


@router.patch("/{question_id}", response_model=QuestionDetail)
def update_question(
    interview_id: int, question_id: int, payload: QuestionUpdate, user: CurrentUser, db: DbSession
):
    question = svc.get_owned_question(db, user, interview_id, question_id)
    updates = payload.model_dump(exclude_unset=True, exclude_none=True)
    if "content" in updates and updates["content"] != question.content and question.answer:
        # The old feedback no longer matches the question.
        if question.answer.feedback:
            db.delete(question.answer.feedback)
            question.answer.feedback = None
    for field, value in updates.items():
        setattr(question, field, value)
    db.commit()
    return svc.question_detail(question)


@router.delete("/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(interview_id: int, question_id: int, user: CurrentUser, db: DbSession) -> None:
    question = svc.get_owned_question(db, user, interview_id, question_id)
    db.delete(question)
    db.flush()
    svc.renumber_questions(db, interview_id)
    db.commit()


@router.put("/{question_id}/answer", response_model=QuestionDetail)
def upsert_answer(
    interview_id: int, question_id: int, payload: AnswerUpsert, user: CurrentUser, db: DbSession
):
    question = svc.get_owned_question(db, user, interview_id, question_id)
    answer = question.answer
    if answer is None:
        answer = Answer(question_id=question.id, content=payload.content)
        db.add(answer)
        question.answer = answer
    elif answer.content != payload.content:
        answer.content = payload.content
        if answer.feedback is not None:
            db.delete(answer.feedback)  # stale: re-evaluate the new answer
            answer.feedback = None
    svc.mark_started(question.interview)
    db.commit()
    db.refresh(question)
    return svc.question_detail(question)


@router.delete("/{question_id}/answer", status_code=status.HTTP_204_NO_CONTENT)
def delete_answer(interview_id: int, question_id: int, user: CurrentUser, db: DbSession) -> None:
    question = svc.get_owned_question(db, user, interview_id, question_id)
    if question.answer is not None:
        db.delete(question.answer)
        db.commit()


@router.post(
    "/{question_id}/evaluate",
    response_model=QuestionDetail,
    dependencies=[Depends(ai_rate_limit)],
)
def evaluate(interview_id: int, question_id: int, user: CurrentUser, db: DbSession):
    question = svc.get_owned_question(db, user, interview_id, question_id)
    svc.evaluate_answer(db, question)
    db.commit()
    return svc.question_detail(question)
