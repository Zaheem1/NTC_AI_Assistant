from fastapi import APIRouter
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.database.session import SessionLocal

router = APIRouter()


@router.get("/healthz")
def healthz():
    return {"status": "ok"}


@router.get("/healthz/db")
def healthz_db():
    try:
        db = SessionLocal()
        db.execute(text("SELECT 1"))
        db.close()
        return {"status": "ok", "database": "connected"}
    except SQLAlchemyError as e:
        return {
            "status": "error",
            "database": "unreachable",
            "detail": str(e),
            "hint": (
                "On Windows: set listen_addresses = 'localhost' in postgresql.conf, "
                "add host rule in pg_hba.conf for 127.0.0.1, restart Postgres. "
                "Or use DATABASE_URL=sqlite:///./ntc.db in backend/.env for local dev."
            ),
        }


@router.get("/version")
def version():
    return {"service": "ntc-enterprise-ai-assistant-api", "version": "1.0.0"}
