from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.auth import CurrentUser, require_admin
from app.dependencies.db import get_db
from app.models.audit import AuditLog
from app.models.chat import Conversation, Message
from app.models.core import User
from app.models.document import Document
from app.schemas.admin import AuditLogOut, StatsOut, UserOut

router = APIRouter()


@router.get("/users", response_model=list[UserOut])
def list_users(_: CurrentUser = Depends(require_admin), db: Session = Depends(get_db)):
    return list(db.scalars(select(User).order_by(User.username)).all())


@router.get("/audit-logs", response_model=list[AuditLogOut])
def list_audit_logs(
    limit: int = Query(default=50, le=200),
    _: CurrentUser = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return list(
        db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit)).all()
    )


@router.get("/stats", response_model=StatsOut)
def stats(_: CurrentUser = Depends(require_admin), db: Session = Depends(get_db)):
    return StatsOut(
        users=db.scalar(select(func.count()).select_from(User)) or 0,
        conversations=db.scalar(select(func.count()).select_from(Conversation)) or 0,
        messages=db.scalar(select(func.count()).select_from(Message)) or 0,
        documents=db.scalar(select(func.count()).select_from(Document)) or 0,
        indexed_documents=db.scalar(
            select(func.count()).select_from(Document).where(Document.status == "indexed")
        )
        or 0,
        audit_events=db.scalar(select(func.count()).select_from(AuditLog)) or 0,
    )
