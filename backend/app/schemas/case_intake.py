
from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class CaseIntakeBase(BaseModel):
    clinic_id: UUID | None = None
    law_firm_id: UUID | None = None
    name: str | None = Field(default=None, max_length=255)
    client_ph: str | None = Field(default=None, max_length=255)
    email: str | None = Field(default=None, max_length=255)
    marital_status: str | None = Field(default=None, max_length=100)
    ssn: str | None = Field(default=None, max_length=50)

    health_insurance: str | None = Field(default=None, max_length=255)
    insurance_member_id: str | None = Field(default=None, max_length=255)

    missed_days_of_work: str | None = Field(default=None, max_length=100)
    employer: str | None = Field(default=None, max_length=255)
    position_title: str | None = Field(default=None, max_length=255)
    hours_per_week: str | None = Field(default=None, max_length=100)

    date_of_loss: date | None = None
    date_of_birth: date | None = None
    ambulance: str | None = Field(default=None, max_length=100)
    injuries: str | None = None
    vehicle_drivable: str | None = Field(default=None, max_length=100)
    vehicle_location: str | None = None

    medical_provider: str | None = None
    treatment: str | None = None
    willing_to_receive_treatment: str | None = Field(
        default=None,
        max_length=100,
    )

    passengers: str | None = None
    address: str | None = None

    emergency_contact_name: str | None = Field(
        default=None,
        max_length=255,
    )
    emergency_contact_relationship: str | None = Field(
        default=None,
        max_length=100,
    )
    emergency_contact_phone: str | None = Field(
        default=None,
        max_length=50,
    )

    appointment_date: date | None = None
    appointment_time: str | None = Field(default=None, max_length=50)
    uber_required: str | None = Field(default=None, max_length=100)

    referred_by: str | None = Field(default=None, max_length=255)
    additional_notes: str | None = None


class CaseIntakeUpdate(CaseIntakeBase):
    pass


class CaseIntakeRead(CaseIntakeBase):
    id: UUID | None = None
    case_id: UUID
    created_at: datetime | None = None
    updated_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
