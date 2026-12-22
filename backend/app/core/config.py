"""Typed application settings loaded from environment variables / `.env`."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

# Resolve relative to this package so `.env` is found even when the process
# cwd is `backend/app` (e.g. `fastapi dev main.py`).
_BACKEND_DIR = Path(__file__).resolve().parents[2]
_ENV_FILE = _BACKEND_DIR / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=_ENV_FILE,
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # --- App -----------------------------------------------------------------
    APP_NAME: str = "AI Interview Coach API"
    ENVIRONMENT: Literal["development", "test", "production"] = "development"
    LOG_LEVEL: str = "INFO"
    API_PREFIX: str = "/api/v1"
    ENABLE_DOCS: bool = True

    # --- Database ------------------------------------------------------------
    DATABASE_URL: str
    DB_POOL_SIZE: int = 5
    DB_MAX_OVERFLOW: int = 10
    DB_POOL_RECYCLE_SECONDS: int = 1800
    DB_ECHO: bool = False

    # --- Auth ----------------------------------------------------------------
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=60, ge=5, le=60 * 24 * 30)
    JWT_ISSUER: str = "ai-interview-coach"
    PASSWORD_RESET_EXPIRE_MINUTES: int = Field(default=30, ge=5, le=24 * 60)
    FRONTEND_URL: str = "http://localhost:3000"

    # --- Email (optional; password reset links are logged when SMTP is unset) -
    SMTP_HOST: str | None = None
    SMTP_PORT: int = Field(default=587, ge=1, le=65535)
    SMTP_USERNAME: str | None = None
    SMTP_PASSWORD: str | None = None
    SMTP_FROM: str | None = None
    SMTP_USE_TLS: bool = True

    # --- HTTP ----------------------------------------------------------------
    CORS_ORIGINS: Annotated[list[str], NoDecode] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    # --- Rate limits (requests per minute) -------------------------------------
    RATE_LIMIT_AUTH_PER_MINUTE: int = 10
    RATE_LIMIT_AI_PER_MINUTE: int = 20

    # --- AI ------------------------------------------------------------------
    AI_PROVIDER: Literal["stub", "openai", "gemini", "groq", "auto"] = "auto"
    GROQ_API_KEY: str | None = None
    GROQ_MODEL: str = "openai/gpt-oss-120b"
    AI_API_KEY: str | None = None
    AI_MODEL: str = "gemini-3.8-flash"
    AI_TIMEOUT_SECONDS: float = Field(default=45.0, gt=0)
    AI_MAX_RETRIES: int = Field(default=2, ge=0, le=5)

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def _split_origins(cls, value: object) -> object:
        if isinstance(value, str):
            value = value.strip()
            if value.startswith("["):
                import json

                return json.loads(value)
            return [item.strip().rstrip("/") for item in value.split(",") if item.strip()]
        return value

    @field_validator("AI_PROVIDER", mode="before")
    @classmethod
    def _normalize_provider(cls, value: object) -> object:
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("SMTP_HOST", "SMTP_USERNAME", "SMTP_PASSWORD", "SMTP_FROM", mode="before")
    @classmethod
    def _empty_smtp_to_none(cls, value: object) -> object:
        if isinstance(value, str) and not value.strip():
            return None
        return value

    @field_validator("FRONTEND_URL")
    @classmethod
    def _strip_frontend_url(cls, value: str) -> str:
        return value.strip().rstrip("/")

    @model_validator(mode="after")
    def _validate_production(self) -> "Settings":
        if self.AI_PROVIDER == "auto":
            self.AI_PROVIDER = "groq" if self.GROQ_API_KEY else "stub"
        if self.AI_PROVIDER == "groq" and not self.GROQ_API_KEY:
            raise ValueError("GROQ_API_KEY is required for Groq")
        if self.AI_PROVIDER in ("openai", "gemini") and not self.AI_API_KEY:
            raise ValueError(f"AI_API_KEY is required when AI_PROVIDER={self.AI_PROVIDER}")
        if self.is_production:
            if len(self.SECRET_KEY) < 32:
                raise ValueError("SECRET_KEY must be at least 32 characters in production")
            if "*" in self.CORS_ORIGINS:
                raise ValueError("Wildcard CORS origins are not allowed in production")
        return self

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"

    @property
    def docs_enabled(self) -> bool:
        return self.ENABLE_DOCS and not self.is_production


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]


settings = get_settings()
