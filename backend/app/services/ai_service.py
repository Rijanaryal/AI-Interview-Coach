"""Provider-independent AI service.

Routers and domain services depend only on `AIService` / `get_ai_service()`.
Concrete providers implement `_generate_raw` / `_evaluate_raw`; this base class
adds timeouts, retries, output validation and safe error messages.
"""

from __future__ import annotations

import asyncio
import json
import logging
import re
from abc import ABC, abstractmethod
from functools import lru_cache

from pydantic import BaseModel, Field, ValidationError, field_validator

from app.core.config import settings
from app.core.errors import AIServiceError

logger = logging.getLogger(__name__)


class GeneratedQuestion(BaseModel):
    content: str = Field(min_length=5, max_length=2000)
    order: int = 0

    @field_validator("content")
    @classmethod
    def _strip(cls, value: str) -> str:
        return value.strip()


class EvaluationResult(BaseModel):
    content: str = Field(min_length=1)
    score: int | None = Field(default=None, ge=0, le=10)
    strengths: str | None = None
    improvements: str | None = None

    @field_validator("score", mode="before")
    @classmethod
    def _coerce_score(cls, value: object) -> object:
        if isinstance(value, float):
            value = round(value)
        if isinstance(value, int):
            return max(0, min(10, value))
        return value

    @field_validator("strengths", "improvements", mode="before")
    @classmethod
    def _join_lists(cls, value: object) -> object:
        if isinstance(value, list):
            return "\n".join(f"- {str(item).strip()}" for item in value if str(item).strip())
        return value


_FENCE = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE)


def parse_json(text: str | None) -> dict:
    """Parse a JSON object from model output, tolerating code fences / chatter."""
    if not text:
        raise ValueError("empty response")
    cleaned = _FENCE.sub("", text.strip())
    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError:
        start, end = cleaned.find("{"), cleaned.rfind("}")
        if start == -1 or end <= start:
            raise
        data = json.loads(cleaned[start : end + 1])
    if not isinstance(data, dict):
        raise ValueError("expected a JSON object")
    return data


class AIService(ABC):
    """Abstract interface for interview AI capabilities."""

    name: str = "ai"

    def __init__(self, *, timeout: float | None = None, max_retries: int | None = None) -> None:
        self.timeout = timeout if timeout is not None else settings.AI_TIMEOUT_SECONDS
        self.max_retries = max_retries if max_retries is not None else settings.AI_MAX_RETRIES

    # -- provider hooks -----------------------------------------------------
    @abstractmethod
    async def _generate_raw(
        self, *, role: str, topic: str | None, count: int, difficulty: str
    ) -> dict: ...

    @abstractmethod
    async def _evaluate_raw(self, *, question: str, answer: str, role: str | None) -> dict: ...

    # -- public API ---------------------------------------------------------
    async def generate_questions(
        self,
        *,
        role: str,
        topic: str | None = None,
        count: int = 5,
        difficulty: str = "medium",
    ) -> list[GeneratedQuestion]:
        async def attempt() -> list[GeneratedQuestion]:
            data = await self._generate_raw(
                role=role, topic=topic, count=count, difficulty=difficulty
            )
            raw = data.get("questions")
            if not isinstance(raw, list) or not raw:
                raise ValueError("response has no questions")
            seen: set[str] = set()
            questions: list[GeneratedQuestion] = []
            for item in raw:
                if isinstance(item, str):
                    item = {"content": item}
                question = GeneratedQuestion.model_validate(item)
                key = question.content.lower()
                if key not in seen:
                    seen.add(key)
                    questions.append(question)
            questions = questions[:count]
            for index, question in enumerate(questions, start=1):
                question.order = index
            return questions

        return await self._run("question generation", attempt)

    async def evaluate_answer(
        self, *, question: str, answer: str, role: str | None = None
    ) -> EvaluationResult:
        async def attempt() -> EvaluationResult:
            data = await self._evaluate_raw(question=question, answer=answer, role=role)
            result = EvaluationResult.model_validate(data)
            if self.name == "groq" and (
                len(result.content.split()) < 35
                or len((result.improvements or "").splitlines()) < 4
            ):
                raise ValueError("Incomplete coaching feedback")
            return result

        return await self._run("answer evaluation", attempt)

    async def _run(self, label: str, fn):
        last_error: Exception | None = None
        for attempt in range(self.max_retries + 1):
            try:
                return await asyncio.wait_for(fn(), timeout=self.timeout)
            except AIServiceError:
                raise
            except asyncio.TimeoutError as exc:
                last_error = exc
                logger.warning("AI %s timed out (attempt %s)", label, attempt + 1)
            except (ValueError, ValidationError, json.JSONDecodeError, KeyError) as exc:
                last_error = exc
                logger.warning("AI %s returned bad output (attempt %s): %s", label, attempt + 1, exc)
            except Exception as exc:  # provider/network errors
                last_error = exc
                logger.warning("AI %s failed (attempt %s): %r", label, attempt + 1, exc)
            if attempt < self.max_retries:
                await asyncio.sleep(min(0.5 * 2**attempt, 4))

        logger.error("AI %s failed after retries", label, exc_info=last_error)
        if isinstance(last_error, asyncio.TimeoutError):
            raise AIServiceError("The AI service took too long to respond. Please try again.")
        raise AIServiceError("The AI service is unavailable right now. Please try again shortly.")


class StubAIService(AIService):
    """Deterministic local provider for development and tests."""

    name = "stub"

    TEMPLATES = [
        "Tell me about yourself and why you want to work as a {role}.",
        "Describe a challenging project related to {focus}. What was your role and the outcome?",
        "How do you approach problem-solving as a {role}? Walk me through a recent example.",
        "What is a recent failure you learned from in {focus}?",
        "How do you keep your {focus} skills up to date?",
        "Describe a time you disagreed with a teammate. How did you resolve it?",
        "What trade-offs do you consider when designing a solution for {focus}?",
        "How do you prioritise when everything feels urgent?",
        "Tell me about a time you had to learn something new quickly.",
        "Where do you want to grow next as a {role}?",
    ]

    async def _generate_raw(self, *, role: str, topic: str | None, count: int, difficulty: str) -> dict:
        focus = topic or "your field"
        return {
            "questions": [
                {"content": template.format(role=role, focus=focus), "order": index}
                for index, template in enumerate(self.TEMPLATES[:count], start=1)
            ]
        }

    async def _evaluate_raw(self, *, question: str, answer: str, role: str | None) -> dict:
        words = len(answer.split())
        score = min(10, max(1, words // 15 + 2))
        return {
            "content": (
                f"Practice mode counted {words} words. The score reflects length only. "
                "Use the checklist below to review your answer for accuracy and relevance."
            ),
            "score": score,
            "strengths": "Practice mode cannot assess specific strengths.",
            "improvements": [
                "Start with one sentence that directly answers the question.",
                "Add a concrete example that shows how you applied the idea.",
                "Explain why you chose that approach and what trade-off you considered.",
                "Close with the outcome or how you would verify your solution.",
            ],
        }


@lru_cache
def get_ai_service() -> AIService:
    """Return the configured provider (one shared client per process)."""
    provider = settings.AI_PROVIDER
    if provider == "stub":
        return StubAIService()
    if provider == "groq":
        from app.services.providers.openai_provider import GroqService

        return GroqService(api_key=settings.GROQ_API_KEY or "", model=settings.GROQ_MODEL)
    if provider == "openai":
        from app.services.providers.openai_provider import OpenAIService

        return OpenAIService(api_key=settings.AI_API_KEY or "", model=settings.AI_MODEL)
    if provider == "gemini":
        from app.services.providers.gemini_provider import GeminiService

        return GeminiService(api_key=settings.AI_API_KEY or "", model=settings.AI_MODEL)
    raise ValueError(f"Unsupported AI_PROVIDER '{provider}'")
