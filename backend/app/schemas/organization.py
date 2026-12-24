from datetime import datetime
from uuid import UUID
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


class OrganizationCreate(BaseModel):
    type: Literal["CLINICA", "FIRMA"]
    nombre: str = Field(min_length=1, max_length=255)
    correo: str | None = Field(default=None, max_length=255)
    direccion: str = Field(min_length=1, max_length=500)
    numero: str | None = Field(default=None, max_length=50)


class OrganizationUpdate(BaseModel):
    nombre: str = Field(min_length=1, max_length=255)
    correo: str | None = Field(default=None, max_length=255)
    direccion: str = Field(min_length=1, max_length=500)
    numero: str | None = Field(default=None, max_length=50)


class OrganizationRead(OrganizationCreate):
    id: UUID
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)
