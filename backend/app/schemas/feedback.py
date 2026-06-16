from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class FeedbackCreate(BaseModel):
    message_id: UUID
    rating: int = Field(ge=-1, le=1)
    comment: str | None = None


class FeedbackOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    message_id: UUID
    actor_username: str
    rating: int
    comment: str | None
    created_at: datetime


class FeedbackStatsOut(BaseModel):
    total: int
    positive: int
    negative: int
    satisfaction_pct: float
