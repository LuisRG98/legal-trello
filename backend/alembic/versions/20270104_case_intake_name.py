"""add name to case intake

Revision ID: 20270104_case_intake_name
Revises: 20270103_user_deleted_at
Create Date: 2027-01-04
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20270104_case_intake_name"
down_revision: Union[str, Sequence[str], None] = "20270103_user_deleted_at"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "case_intakes",
        sa.Column("name", sa.String(length=255), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("case_intakes", "name")
