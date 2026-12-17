
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class DocumentSearchAssignee(BaseModel):
    full_name: str
    nickname: str
    role: str

    model_config = ConfigDict(from_attributes=True)


class DocumentSearchCase(BaseModel):
    id: UUID
    case_number: str
    location: str | None
    status_code: str
    assigned_to: DocumentSearchAssignee | None = None

    model_config = ConfigDict(from_attributes=True)


class DocumentSearchItem(BaseModel):
    id: UUID
    original_filename: str
    uploaded_at: datetime
    case: DocumentSearchCase

    model_config = ConfigDict(from_attributes=True)


class DocumentSearchResponse(BaseModel):
    items: list[DocumentSearchItem]
    total: int
    page: int
    page_size: int
    pages: int
