"""Consistent error responses.

Every error body has the shape::

    {"detail": "<human readable message>", "code": "<machine code>", "request_id": "..."}

`detail` stays a string (FastAPI's convention) so simple clients keep working;
validation errors additionally carry a list of `errors`.
"""

from __future__ import annotations

import logging

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.core.logging import request_id_ctx

logger = logging.getLogger(__name__)


class AppError(Exception):
    status_code: int = status.HTTP_400_BAD_REQUEST
    code: str = "bad_request"

    def __init__(self, detail: str, *, code: str | None = None, status_code: int | None = None):
        super().__init__(detail)
        self.detail = detail
        if code:
            self.code = code
        if status_code:
            self.status_code = status_code


class NotFoundError(AppError):
    status_code = status.HTTP_404_NOT_FOUND
    code = "not_found"


class ConflictError(AppError):
    status_code = status.HTTP_409_CONFLICT
    code = "conflict"


class AuthError(AppError):
    status_code = status.HTTP_401_UNAUTHORIZED
    code = "unauthorized"


class RateLimitError(AppError):
    status_code = status.HTTP_429_TOO_MANY_REQUESTS
    code = "rate_limited"

    def __init__(self, detail: str, retry_after: int):
        super().__init__(detail)
        self.retry_after = retry_after


class AIServiceError(AppError):
    """Raised when the AI provider fails. The message is safe to show users."""

    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    code = "ai_unavailable"


_STATUS_CODES = {
    400: "bad_request",
    401: "unauthorized",
    403: "forbidden",
    404: "not_found",
    405: "method_not_allowed",
    409: "conflict",
    422: "validation_error",
    429: "rate_limited",
}


def _friendly_message(err: dict) -> str:
    msg = str(err.get("msg", "Invalid value"))
    if "valid email address" in msg:
        return "enter a valid email address"
    # Pydantic prefixes custom validator errors with "Value error, ".
    return msg.removeprefix("Value error, ")


def _body(detail: str, code: str, **extra: object) -> dict[str, object]:
    return {"detail": detail, "code": code, "request_id": request_id_ctx.get(), **extra}


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def _app_error(_: Request, exc: AppError) -> JSONResponse:
        headers: dict[str, str] = {}
        if isinstance(exc, AuthError):
            headers["WWW-Authenticate"] = "Bearer"
        if isinstance(exc, RateLimitError):
            headers["Retry-After"] = str(exc.retry_after)
        return JSONResponse(
            _body(exc.detail, exc.code), status_code=exc.status_code, headers=headers
        )

    @app.exception_handler(HTTPException)
    async def _http_error(_: Request, exc: HTTPException) -> JSONResponse:
        detail = exc.detail if isinstance(exc.detail, str) else "Request failed"
        code = _STATUS_CODES.get(exc.status_code, "error")
        return JSONResponse(
            _body(detail, code),
            status_code=exc.status_code,
            headers=getattr(exc, "headers", None),
        )

    @app.exception_handler(RequestValidationError)
    async def _validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
        errors = [
            {
                "field": ".".join(str(part) for part in err.get("loc", ()) if part != "body"),
                "message": _friendly_message(err),
            }
            for err in exc.errors()
        ]
        first = errors[0] if errors else None
        if first is None:
            detail = "Invalid request"
        elif first["field"]:
            label = first["field"].rsplit(".", 1)[-1].replace("_", " ").capitalize()
            detail = f"{label}: {first['message']}"
        else:
            detail = first["message"]
        return JSONResponse(
            _body(detail, "validation_error", errors=errors),
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        )

    @app.exception_handler(Exception)
    async def _unhandled(_: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled error", exc_info=exc)
        return JSONResponse(
            _body("Internal server error", "internal_error"),
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
