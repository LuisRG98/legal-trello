
from datetime import date, datetime, timezone
from uuid import UUID, uuid4

from sqlalchemy import Date, DateTime, ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base


class CaseIntake(Base):
    __tablename__ = "case_intakes"

    __table_args__ = (
        UniqueConstraint("case_id", name="uq_case_intakes_case_id"),
    )

    id: Mapped[UUID] = mapped_column(
        primary_key=True,
        default=uuid4,
    )

    case_id: Mapped[UUID] = mapped_column(
        ForeignKey("cases.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    clinic_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("organizations.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    law_firm_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("organizations.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # Client information
    name: Mapped[str | None] = mapped_column(String(255))
    client_ph: Mapped[str | None] = mapped_column(String(255))
    email: Mapped[str | None] = mapped_column(String(255))
    marital_status: Mapped[str | None] = mapped_column(String(100))
    ssn: Mapped[str | None] = mapped_column(String(50))

    # Insurance
    health_insurance: Mapped[str | None] = mapped_column(String(255))
    insurance_member_id: Mapped[str | None] = mapped_column(String(255))

    # Employment
    missed_days_of_work: Mapped[str | None] = mapped_column(String(100))
    employer: Mapped[str | None] = mapped_column(String(255))
    position_title: Mapped[str | None] = mapped_column(String(255))
    hours_per_week: Mapped[str | None] = mapped_column(String(100))

    # Accident information
    date_of_loss: Mapped[date | None] = mapped_column(Date)
    date_of_birth: Mapped[date | None] = mapped_column(Date)
    ambulance: Mapped[str | None] = mapped_column(String(100))
    injuries: Mapped[str | None] = mapped_column(Text)
    vehicle_drivable: Mapped[str | None] = mapped_column(String(100))
    vehicle_location: Mapped[str | None] = mapped_column(Text)

    # Medical information
    medical_provider: Mapped[str | None] = mapped_column(Text)
    treatment: Mapped[str | None] = mapped_column(Text)
    willing_to_receive_treatment: Mapped[str | None] = mapped_column(
        String(100)
    )

    # Additional information
    passengers: Mapped[str | None] = mapped_column(Text)
    address: Mapped[str | None] = mapped_column(Text)

    # Emergency contact
    emergency_contact_name: Mapped[str | None] = mapped_column(
        String(255)
    )
    emergency_contact_relationship: Mapped[str | None] = mapped_column(
        String(100)
    )
    emergency_contact_phone: Mapped[str | None] = mapped_column(
        String(50)
    )

    # Appointment
    appointment_date: Mapped[date | None] = mapped_column(Date)
    appointment_time: Mapped[str | None] = mapped_column(String(50))
    uber_required: Mapped[str | None] = mapped_column(String(100))

    # Referral and notes
    referred_by: Mapped[str | None] = mapped_column(String(255))
    additional_notes: Mapped[str | None] = mapped_column(Text)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    case = relationship(
        "Case",
        back_populates="intake",
    )
