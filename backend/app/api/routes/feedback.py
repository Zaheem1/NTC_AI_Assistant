from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.auth import CurrentUser, get_current_user, require_admin
from app.dependencies.db import get_db
from app.models.chat import Message
from app.models.feedback import MessageFeedback
from app.schemas.feedback import FeedbackCreate, FeedbackOut, FeedbackStatsOut
from app.services.audit_service import AuditService

router = APIRouter()


@router.post("", response_model=FeedbackOut, status_code=201)
def submit_feedback(
    payload: FeedbackCreate,
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    msg = db.get(Message, payload.message_id)
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")

    existing = db.scalar(
        select(MessageFeedback).where(
            MessageFeedback.message_id == payload.message_id,
            MessageFeedback.actor_username == user.username,
        )
    )
    if existing:
        existing.rating = payload.rating
        existing.comment = payload.comment
        db.commit()
        db.refresh(existing)
        fb = existing
    else:
        fb = MessageFeedback(
            message_id=payload.message_id,
            actor_username=user.username,
            rating=payload.rating,
            comment=payload.comment,
        )
        db.add(fb)
        db.commit()
        db.refresh(fb)

    AuditService(db).log(
        actor_username=user.username,
        action="feedback.submit",
        resource_type="message",
        resource_id=str(payload.message_id),
        detail=f"rating={payload.rating}",
    )
    return fb


@router.get("/stats", response_model=FeedbackStatsOut)
def feedback_stats(_: CurrentUser = Depends(require_admin), db: Session = Depends(get_db)):
    total = db.scalar(select(func.count()).select_from(MessageFeedback)) or 0
    positive = (
        db.scalar(
            select(func.count()).select_from(MessageFeedback).where(MessageFeedback.rating > 0)
        )
        or 0
    )
    negative = (
        db.scalar(
            select(func.count()).select_from(MessageFeedback).where(MessageFeedback.rating < 0)
        )
        or 0
    )
    pct = round((positive / total) * 100, 1) if total else 0.0
    return FeedbackStatsOut(
        total=total, positive=positive, negative=negative, satisfaction_pct=pct
    )
