import asyncio

from google import genai
from google.genai import types

from app.core.config import settings

MODELS = [
    "gemini-4-argon",
    "gemini-4-carbon",
    "gemini-4-neon",
    "gemini-4-hydrogen",
    "gemini-3.8-flash",
    "gemini-3.5-flash",
    "gemini-2.5-flash",
]


async def probe() -> None:
    client = genai.Client(api_key=settings.AI_API_KEY)
    for model in MODELS:
        try:
            response = await asyncio.wait_for(
                client.aio.models.generate_content(
                    model=model,
                    contents="Reply with the word ok.",
                    config=types.GenerateContentConfig(
                        automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
                    ),
                ),
                timeout=40,
            )
            text = (response.text or "").replace("\n", " ")[:80]
            print(f"{model}: OK {text}", flush=True)
        except Exception as exc:
            message = str(exc).replace("\n", " ")
            print(f"{model}: FAIL {type(exc).__name__} {message[:240]}", flush=True)


if __name__ == "__main__":
    asyncio.run(probe())
