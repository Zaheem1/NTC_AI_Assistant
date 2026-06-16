import uuid
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.auth import CurrentUser
from app.models.chat import Conversation, Message


class ConversationService:
    def __init__(self, db: Session):
        self.db = db

    def list_for_user(self, user: CurrentUser, *, department: str | None = None) -> list[Conversation]:
        stmt = (
            select(Conversation)
            .where(Conversation.owner_username == user.username)
            .options(selectinload(Conversation.messages))
            .order_by(Conversation.updated_at.desc())
        )
        if department and department != "All":
            stmt = stmt.where(Conversation.department == department)
        return list(self.db.scalars(stmt).all())

    def get_for_user(self, user: CurrentUser, conversation_id: uuid.UUID) -> Conversation | None:
        return self.db.scalar(
            select(Conversation)
            .where(Conversation.id == conversation_id, Conversation.owner_username == user.username)
            .options(selectinload(Conversation.messages))
        )

    def create(
        self,
        user: CurrentUser,
        *,
        title: str,
        department: str,
        with_welcome_message: bool = True,
    ) -> Conversation:
        convo = Conversation(owner_username=user.username, title=title, department=department)
        self.db.add(convo)
        self.db.flush()
        if with_welcome_message:
            self.db.add(
                Message(conversation_id=convo.id, role="assistant", content="How can I help?")
            )
        self.db.commit()
        loaded = self.get_for_user(user, convo.id)
        if not loaded:
            raise RuntimeError("Conversation not found after create")
        return loaded

    def delete(self, user: CurrentUser, conversation_id: uuid.UUID) -> bool:
        convo = self.get_for_user(user, conversation_id)
        if not convo:
            return False
        self.db.delete(convo)
        self.db.commit()
        return True

    def add_message(self, convo: Conversation, *, role: str, content: str) -> Message:
        msg = Message(conversation_id=convo.id, role=role, content=content)
        self.db.add(msg)
        convo.updated_at = datetime.now(timezone.utc)
        self.db.commit()
        self.db.refresh(msg)
        return msg

    def update_title_if_default(self, convo: Conversation, user_text: str) -> None:
        if convo.title == "New conversation" and user_text.strip():
            convo.title = user_text.strip()[:200]
            self.db.commit()
