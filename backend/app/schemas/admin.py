from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    username: str
    department_name: str
    role: str


class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    actor_username: str
    action: str
    resource_type: str
    resource_id: str | None
    detail: str | None
    created_at: datetime


class StatsOut(BaseModel):
    users: int
    conversations: int
    messages: int
    documents: int
    indexed_documents: int
    audit_events: int
