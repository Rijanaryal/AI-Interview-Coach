"""Gemini implementation of the AIService interface."""

from __future__ import annotations

from google import genai
from google.genai import types

from app.services import prompts
from app.services.ai_service import AIService, parse_json

_AFC_DISABLED = types.AutomaticFunctionCallingConfig(disable=True)


class GeminiService(AIService):
    name = "gemini"

    def __init__(self, *, api_key: str, model: str, **kwargs) -> None:
        super().__init__(**kwargs)
        self.client = genai.Client(api_key=api_key)
        self.model = model

    async def _complete(self, *, system: str, prompt: str, temperature: float) -> dict:
        response = await self.client.aio.models.generate_content(
            model=self.model,
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=temperature,
                response_mime_type="application/json",
                system_instruction=system,
                automatic_function_calling=_AFC_DISABLED,
            ),
        )
        return parse_json(response.text)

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
