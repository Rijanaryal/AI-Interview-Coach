from __future__ import annotations

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.core.database import check_database
from app.core.config import settings

router = APIRouter(prefix="/health", tags=["health"])


@router.get("/live")
def live() -> dict[str, str]:
    if settings.ENVIRONMENT == "development":
        return {"status": "ok", "ai_provider": settings.AI_PROVIDER}
    return {"status": "ok"}


@router.get("/ready")
def ready() -> JSONResponse:
    db_ok = check_database()
    return JSONResponse(
        {"status": "ok" if db_ok else "unavailable", "database": db_ok},
        status_code=200 if db_ok else 503,
    )
