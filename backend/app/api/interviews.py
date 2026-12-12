from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import func, select

from app.api.deps import CurrentUser, DbSession, ai_rate_limit
from app.models import Interview
from app.schemas import (
    DashboardStats,
    InterviewCreate,
    InterviewDetail,
    InterviewList,
    InterviewUpdate,
)
from app.schemas.common import InterviewStatusLiteral
from app.services import interview_service as svc

router = APIRouter(prefix="/interviews", tags=["interviews"])


@router.get("", response_model=InterviewList)
def list_interviews(
    user: CurrentUser,
    db: DbSession,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
    status_filter: Annotated[InterviewStatusLiteral | None, Query(alias="status")] = None,
    q: Annotated[str | None, Query(max_length=100)] = None,
):
    filters = [Interview.user_id == user.id]
    if status_filter:
        filters.append(Interview.status == status_filter)
    if q:
        filters.append(Interview.title.ilike(f"%{q.strip()}%"))

    total = db.scalar(select(func.count(Interview.id)).where(*filters)) or 0
    interviews = db.scalars(
        select(Interview)
        .where(*filters)
        .order_by(Interview.created_at.desc(), Interview.id.desc())
        .limit(limit)
        .offset(offset)
    ).all()
    return InterviewList(items=svc.summarize(db, list(interviews)), total=total, limit=limit, offset=offset)


@router.get("/stats", response_model=DashboardStats)
def get_stats(user: CurrentUser, db: DbSession):
    return svc.dashboard_stats(db, user)


@router.post("", response_model=InterviewDetail, status_code=status.HTTP_201_CREATED)
def create_interview(payload: InterviewCreate, user: CurrentUser, db: DbSession):
    interview = Interview(
        user_id=user.id,
        title=payload.title,
        role=payload.role,
        topic=payload.topic,
        difficulty=payload.difficulty,
    )
    db.add(interview)
    db.commit()

    if payload.question_count:
        ai_rate_limit(user)
        # The interview is already saved, so an AI failure still leaves a usable
        # (empty) interview; the client can retry generation from its page.
        svc.generate_questions(db, interview, count=payload.question_count)
        svc.mark_started(interview)
        db.commit()

    return svc.interview_detail(svc.get_owned_interview(db, user, interview.id, with_tree=True))


@router.get("/{interview_id}", response_model=InterviewDetail)
def get_interview(interview_id: int, user: CurrentUser, db: DbSession):
    return svc.interview_detail(svc.get_owned_interview(db, user, interview_id, with_tree=True))


@router.patch("/{interview_id}", response_model=InterviewDetail)
def update_interview(interview_id: int, payload: InterviewUpdate, user: CurrentUser, db: DbSession):
    interview = svc.get_owned_interview(db, user, interview_id, with_tree=True)
    updates = payload.model_dump(exclude_unset=True)
    new_status = updates.pop("status", None)
    for field, value in updates.items():
        if field in {"title", "difficulty"} and value is None:
            continue
        setattr(interview, field, value)
    if new_status:
        svc.set_status(interview, new_status)
    db.commit()
    return svc.interview_detail(interview)


@router.delete("/{interview_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_interview(interview_id: int, user: CurrentUser, db: DbSession) -> None:
    db.delete(svc.get_owned_interview(db, user, interview_id))
    db.commit()
