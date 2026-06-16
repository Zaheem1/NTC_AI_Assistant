import logging

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.security import create_access_token

logger = logging.getLogger(__name__)
from app.dependencies.db import get_db
from app.services.audit_service import AuditService
from app.services.user_service import UserService

router = APIRouter()


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    if not payload.username or not payload.password:
        raise HTTPException(status_code=400, detail="Missing credentials")

    role = "admin" if payload.username.lower() == "admin" else "user"
    department = "IT"

    try:
        UserService(db).get_or_create(username=payload.username, department=department, role=role)
        token = create_access_token(
            subject=payload.username,
            claims={"dept": department, "roles": [role, "user"]},
        )
        AuditService(db).log(
            actor_username=payload.username,
            action="auth.login",
            resource_type="user",
            resource_id=payload.username,
        )
        return TokenResponse(access_token=token)
    except SQLAlchemyError as e:
        logger.exception("Login failed — database error")
        raise HTTPException(
            status_code=503,
            detail=(
                "Database connection failed. On Windows Postgres: enable TCP in postgresql.conf "
                "(listen_addresses = 'localhost'), allow 127.0.0.1 in pg_hba.conf, restart Postgres. "
                "Quick workaround: set DATABASE_URL=sqlite:///./ntc.db in backend/.env and run "
                "alembic upgrade head."
            ),
        ) from e
