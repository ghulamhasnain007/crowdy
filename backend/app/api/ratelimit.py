import time
from collections import defaultdict, deque

from app.errors import DomainError


class TooManyRequests(DomainError):
    status_code = 429


class RateLimiter:
    """Small in-memory sliding window per client. Use a shared store if you run several app instances."""

    def __init__(self, per_minute: int):
        self.per_minute = per_minute
        self.hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str) -> None:
        now = time.monotonic()
        window = self.hits[key]
        while window and now - window[0] > 60:
            window.popleft()
        if len(window) >= self.per_minute:
            raise TooManyRequests("Too many submissions. Wait a minute and try again")
        window.append(now)
