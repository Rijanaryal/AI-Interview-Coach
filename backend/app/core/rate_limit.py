"""Small in-process sliding-window rate limiter.

Good enough for a single instance. When running several replicas, swap the
storage for Redis so limits are shared across processes.
"""

from __future__ import annotations

import math
import threading
import time
from collections import defaultdict, deque

from fastapi import Request

from app.core.errors import RateLimitError


class SlidingWindowLimiter:
    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def hit(self, key: str, limit: int, window_seconds: float = 60.0) -> None:
        if limit <= 0:
            return
        now = time.monotonic()
        with self._lock:
            bucket = self._hits[key]
            while bucket and bucket[0] <= now - window_seconds:
                bucket.popleft()
            if len(bucket) >= limit:
                retry_after = max(1, math.ceil(bucket[0] + window_seconds - now))
                raise RateLimitError(
                    "Too many requests. Please slow down and try again shortly.",
                    retry_after=retry_after,
                )
            bucket.append(now)

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


limiter = SlidingWindowLimiter()


def client_ip(request: Request) -> str:
    # Uvicorn's --proxy-headers already rewrites request.client from
    # X-Forwarded-For for trusted proxies, so we do not parse it ourselves.
    return request.client.host if request.client else "unknown"
