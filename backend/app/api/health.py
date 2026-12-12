from __future__ import annotations

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.core.database import check_database

router = APIRouter(prefix="/health", tags=["health"])


@router.get("/live")
def live() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/ready")
def ready() -> JSONResponse:
    db_ok = check_database()
    return JSONResponse(
        {"status": "ok" if db_ok else "unavailable", "database": db_ok},
        status_code=200 if db_ok else 503,
    )
