
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


CaseLocation = Literal[
    "Indianapolis",
    "Oklahoma",
    "Santa Fe",
]


class CaseLocationUpdate(BaseModel):
    location: CaseLocation | None = None


class CaseBulkLocationUpdate(BaseModel):
    case_ids: list[UUID] = Field(
        min_length=1,
        max_length=100,
    )
    location: CaseLocation | None = None


class CaseBulkLocationResponse(BaseModel):
    updated_count: int
