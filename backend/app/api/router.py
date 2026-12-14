from fastapi import APIRouter

from app.api import auth, interviews, questions, users

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(interviews.router)
api_router.include_router(questions.router)
