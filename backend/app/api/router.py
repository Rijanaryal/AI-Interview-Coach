from fastapi import APIRouter

from app.api import auth, interviews, questions, support, users

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(interviews.router)
api_router.include_router(questions.router)
api_router.include_router(support.router)
