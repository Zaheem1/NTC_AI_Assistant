import logging

import redis
from redis import Redis

from app.core.settings import Settings

logger = logging.getLogger(__name__)
_client: Redis | None = None


def get_redis() -> Redis:
    global _client
    if _client is None:
        _client = redis.from_url(Settings().redis_url, decode_responses=True)
    return _client


def redis_ping() -> bool:
    try:
        get_redis().ping()
        return True
    except Exception as e:
        logger.warning("Redis unavailable: %s", e)
        return False
