import time

import httpx
from fastapi import APIRouter, Response
from prometheus_client import CONTENT_TYPE_LATEST, generate_latest
from qdrant_client import QdrantClient
from sqlalchemy import text

from app.core.settings import Settings
from app.database.session import SessionLocal
from app.services.redis_client import redis_ping

router = APIRouter()

_start = time.time()


@router.get("/status")
def status():
    settings = Settings()
    checks: dict[str, str] = {"api": "ok"}

    try:
        db = SessionLocal()
        db.execute(text("SELECT 1"))
        db.close()
        checks["postgres"] = "ok"
    except Exception as e:
        checks["postgres"] = f"error: {e}"

    checks["redis"] = "ok" if redis_ping() else "error: unreachable"

    try:
        QdrantClient(url=settings.qdrant_url).get_collections()
        checks["qdrant"] = "ok"
    except Exception as e:
        checks["qdrant"] = f"error: {e}"

    if settings.ollama_base_url:
        try:
            httpx.get(f"{settings.ollama_base_url.rstrip('/')}/api/tags", timeout=3.0)
            checks["ollama"] = "ok"
        except Exception as e:
            checks["ollama"] = f"error: {e}"

    healthy = all(v == "ok" for k, v in checks.items() if k not in {"ollama"})
    return {
        "status": "healthy" if healthy else "degraded",
        "uptime_seconds": int(time.time() - _start),
        "checks": checks,
        "observability": {
            "prometheus": "http://localhost:9090",
            "grafana": "http://localhost:3000",
            "loki": "http://localhost:3100",
        },
    }


@router.get("/metrics")
def metrics():
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)
