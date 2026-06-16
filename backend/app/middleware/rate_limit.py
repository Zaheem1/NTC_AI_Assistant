import time

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse

from app.services.redis_client import get_redis, redis_ping

# path prefix -> (max_requests, window_seconds)
LIMITS: dict[str, tuple[int, int]] = {
    "/api/v1/auth/login": (20, 60),
    "/api/v1/chat/stream": (40, 60),
    "/api/v1/documents/upload": (15, 60),
}


class RateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        if not redis_ping():
            return await call_next(request)

        path = request.url.path
        limit_rule = next((v for k, v in LIMITS.items() if path.startswith(k)), None)
        if not limit_rule:
            return await call_next(request)

        max_req, window = limit_rule
        client = request.client.host if request.client else "unknown"
        auth = request.headers.get("authorization", "")[:32]
        key = f"ntc:rl:{path}:{client}:{auth}"

        try:
            r = get_redis()
            count = r.incr(key)
            if count == 1:
                r.expire(key, window)
            if count > max_req:
                return JSONResponse(
                    status_code=429,
                    content={
                        "detail": f"Rate limit exceeded. Max {max_req} requests per {window}s."
                    },
                    headers={"Retry-After": str(window)},
                )
        except Exception:
            pass

        return await call_next(request)
