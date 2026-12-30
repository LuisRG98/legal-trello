
from uuid import UUID

from pydantic import BaseModel, Field


CaseLocation = str


class CaseLocationUpdate(BaseModel):
    location: str | None = None


class CaseBulkLocationUpdate(BaseModel):
    case_ids: list[UUID] = Field(
        min_length=1,
        max_length=100,
    )
    location: str | None = None


class CaseBulkLocationResponse(BaseModel):
    updated_count: int
