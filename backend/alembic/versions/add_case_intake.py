
"""create case intake table

Revision ID: e3a91c7b2d40
Revises: c2d8e4a91f60
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e3a91c7b2d40"
down_revision: Union[str, Sequence[str], None] = "c2d8e4a91f60"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "case_intakes",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("case_id", sa.Uuid(), nullable=False),

        sa.Column("client_ph", sa.String(length=255), nullable=True),
        sa.Column("email", sa.String(length=255), nullable=True),
        sa.Column("marital_status", sa.String(length=100), nullable=True),
        sa.Column("ssn", sa.String(length=50), nullable=True),

        sa.Column("health_insurance", sa.String(length=255), nullable=True),
        sa.Column("insurance_member_id", sa.String(length=255), nullable=True),

        sa.Column("missed_days_of_work", sa.String(length=100), nullable=True),
        sa.Column("employer", sa.String(length=255), nullable=True),
        sa.Column("position_title", sa.String(length=255), nullable=True),
        sa.Column("hours_per_week", sa.String(length=100), nullable=True),

        sa.Column("date_of_loss", sa.Date(), nullable=True),
        sa.Column("date_of_birth", sa.Date(), nullable=True),
        sa.Column("ambulance", sa.String(length=100), nullable=True),
        sa.Column("injuries", sa.Text(), nullable=True),
        sa.Column("vehicle_drivable", sa.String(length=100), nullable=True),
        sa.Column("vehicle_location", sa.Text(), nullable=True),

        sa.Column("medical_provider", sa.Text(), nullable=True),
        sa.Column("treatment", sa.Text(), nullable=True),
        sa.Column(
            "willing_to_receive_treatment",
            sa.String(length=100),
            nullable=True,
        ),

        sa.Column("passengers", sa.Text(), nullable=True),
        sa.Column("address", sa.Text(), nullable=True),

        sa.Column("emergency_contact_name", sa.String(length=255), nullable=True),
        sa.Column(
            "emergency_contact_relationship",
            sa.String(length=100),
            nullable=True,
        ),
        sa.Column("emergency_contact_phone", sa.String(length=50), nullable=True),

        sa.Column("appointment_date", sa.Date(), nullable=True),
        sa.Column("appointment_time", sa.String(length=50), nullable=True),
        sa.Column("uber_required", sa.String(length=100), nullable=True),

        sa.Column("referred_by", sa.String(length=255), nullable=True),
        sa.Column("additional_notes", sa.Text(), nullable=True),

        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),

        sa.ForeignKeyConstraint(
            ["case_id"],
            ["cases.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("case_id", name="uq_case_intakes_case_id"),
    )

    op.create_index(
        "ix_case_intakes_case_id",
        "case_intakes",
        ["case_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(
        "ix_case_intakes_case_id",
        table_name="case_intakes",
    )
    op.drop_table("case_intakes")
