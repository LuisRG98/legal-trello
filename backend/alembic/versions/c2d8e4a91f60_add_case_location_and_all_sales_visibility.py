
"""add case location and all sales visibility

Revision ID: c2d8e4a91f60
Revises: b7c2a6f9e314
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c2d8e4a91f60"
down_revision: Union[str, Sequence[str], None] = "b7c2a6f9e314"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "cases",
        sa.Column(
            "location",
            sa.String(length=50),
            nullable=True,
        ),
    )

    op.add_column(
        "cases",
        sa.Column(
            "visible_to_all_sales",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
    )

    op.create_index(
        "ix_cases_location",
        "cases",
        ["location"],
        unique=False,
    )

    op.create_index(
        "ix_cases_visible_to_all_sales",
        "cases",
        ["visible_to_all_sales"],
        unique=False,
    )

    op.create_check_constraint(
        "ck_cases_valid_location",
        "cases",
        "location IS NULL OR location IN "
        "('Indianapolis', 'Oklahoma', 'Santa Fe')",
    )

    op.create_check_constraint(
        "ck_cases_all_sales_without_individual_assignee",
        "cases",
        "NOT (visible_to_all_sales = true AND assigned_to_id IS NOT NULL)",
    )


def downgrade() -> None:
    op.drop_constraint(
        "ck_cases_all_sales_without_individual_assignee",
        "cases",
        type_="check",
    )

    op.drop_constraint(
        "ck_cases_valid_location",
        "cases",
        type_="check",
    )

    op.drop_index(
        "ix_cases_visible_to_all_sales",
        table_name="cases",
    )

    op.drop_index(
        "ix_cases_location",
        table_name="cases",
    )

    op.drop_column("cases", "visible_to_all_sales")
    op.drop_column("cases", "location")
