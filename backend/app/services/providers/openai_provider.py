"""OpenAI implementation of the AIService interface."""

from __future__ import annotations

from openai import AsyncOpenAI

from app.services import prompts
from app.services.ai_service import AIService, parse_json


class OpenAIService(AIService):
    name = "openai"
    base_url: str | None = None

    def __init__(self, *, api_key: str, model: str, **kwargs) -> None:
        super().__init__(**kwargs)
        # Retries are handled by AIService; disable the SDK's own to avoid multiplying them.
        self.client = AsyncOpenAI(api_key=api_key, base_url=self.base_url, max_retries=0)
        self.model = model

    async def _complete(self, *, system: str, prompt: str, temperature: float) -> dict:
        response = await self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": prompt},
            ],
            temperature=temperature,
            response_format={"type": "json_object"},
        )
        return parse_json(response.choices[0].message.content)

    async def _generate_raw(self, *, role, topic, count, difficulty) -> dict:
        return await self._complete(
            system=prompts.GENERATE_SYSTEM,
            prompt=prompts.generate_prompt(role=role, topic=topic, count=count, difficulty=difficulty),
            temperature=0.8,
        )

    async def _evaluate_raw(self, *, question, answer, role) -> dict:
        return await self._complete(
            system=prompts.EVALUATE_SYSTEM,
            prompt=prompts.evaluate_prompt(question=question, answer=answer, role=role),
            temperature=0.3,
        )


class GroqService(OpenAIService):
    name = "groq"
    base_url = "https://api.groq.com/openai/v1"
