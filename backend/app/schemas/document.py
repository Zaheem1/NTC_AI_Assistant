from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    original_filename: str
    content_type: str
    department: str
    tags: str
    version: int
    status: str
    chunk_count: int
    error_message: str | None
    owner_username: str
    created_at: datetime
    updated_at: datetime
