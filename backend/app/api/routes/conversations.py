import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.auth import CurrentUser, get_current_user
from app.dependencies.db import get_db
from app.schemas.conversation import ConversationCreate, ConversationOut
from app.services.audit_service import AuditService
from app.services.conversation_service import ConversationService
from app.services.user_service import UserService

router = APIRouter()


@router.get("", response_model=list[ConversationOut])
def list_conversations(
    department: str | None = Query(default=None),
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    UserService(db).get_or_create(username=user.username, department=user.department)
    return ConversationService(db).list_for_user(user, department=department)


@router.get("/{conversation_id}", response_model=ConversationOut)
def get_conversation(
    conversation_id: uuid.UUID,
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    convo = ConversationService(db).get_for_user(user, conversation_id)
    if not convo:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return convo


@router.post("", response_model=ConversationOut, status_code=201)
def create_conversation(
    payload: ConversationCreate,
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    convo = ConversationService(db).create(user, title=payload.title, department=payload.department)
    AuditService(db).log(
        actor_username=user.username,
        action="conversation.create",
        resource_type="conversation",
        resource_id=str(convo.id),
    )
    return convo


@router.delete("/{conversation_id}", status_code=204)
def delete_conversation(
    conversation_id: uuid.UUID,
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not ConversationService(db).delete(user, conversation_id):
        raise HTTPException(status_code=404, detail="Conversation not found")
    from app.services.context_service import ContextService

    ContextService().clear(str(conversation_id))
    AuditService(db).log(
        actor_username=user.username,
        action="conversation.delete",
        resource_type="conversation",
        resource_id=str(conversation_id),
    )
