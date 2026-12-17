
from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


CaseLocation = Literal["Indianapolis", "Oklahoma", "Santa Fe"]


class CaseCreate(BaseModel):
    location: CaseLocation | None = None


class CaseBulkDeleteRequest(BaseModel):
    case_ids: list[UUID] = Field(min_length=1, max_length=100)


class CaseDeleteResponse(BaseModel):
    deleted_count: int


class CaseStatusUpdate(BaseModel):
    status_code: str = Field(min_length=1, max_length=50)


class CaseAssignmentUpdate(BaseModel):
    assigned_to_id: UUID | None = None
    visible_to_all_sales: bool = False

    @model_validator(mode="after")
    def validate_assignment(self):
        if self.visible_to_all_sales and self.assigned_to_id is not None:
            raise ValueError(
                "A case cannot have an individual assignee and ALL visibility at the same time."
            )
        return self


class CaseBulkAssignmentUpdate(BaseModel):
    case_ids: list[UUID] = Field(min_length=1, max_length=100)
    assigned_to_id: UUID | None = None
    visible_to_all_sales: bool = False

    @model_validator(mode="after")
    def validate_assignment(self):
        if self.visible_to_all_sales and self.assigned_to_id is not None:
            raise ValueError(
                "A case cannot have an individual assignee and ALL visibility at the same time."
            )
        return self


class CaseBulkAssignmentResponse(BaseModel):
    updated_count: int


class CaseAssigneeRead(BaseModel):
    id: UUID
    full_name: str
    nickname: str
    role: str

    model_config = ConfigDict(from_attributes=True)


class CaseRead(BaseModel):
    id: UUID
    case_number: str
    status_id: UUID
    assigned_to_id: UUID | None
    location: CaseLocation | None
    visible_to_all_sales: bool
    created_by_id: UUID
    created_at: datetime
    updated_at: datetime
    completed_at: datetime | None
    assigned_to: CaseAssigneeRead | None = None

    model_config = ConfigDict(from_attributes=True)


class CaseListItem(BaseModel):
    id: UUID
    case_number: str

    status_id: UUID
    status_code: str

    assigned_to_id: UUID | None
    assigned_to: CaseAssigneeRead | None = None

    location: CaseLocation | None
    visible_to_all_sales: bool

    created_by_id: UUID
    created_at: datetime
    updated_at: datetime
    completed_at: datetime | None

    model_config = ConfigDict(from_attributes=True)


class CaseListResponse(BaseModel):
    items: list[CaseListItem]
    total: int
    page: int
    page_size: int
    pages: int
