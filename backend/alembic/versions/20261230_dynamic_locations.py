"""add dynamic location catalog with case history snapshots"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "20261230_dynamic_locations"
down_revision: Union[str, Sequence[str], None] = "20261229_seller_chats"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "locations",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=50), nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.true(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name"),
    )
    op.create_index("ix_locations_name", "locations", ["name"], unique=False)
    op.execute("INSERT INTO locations (id, name, is_active) VALUES (gen_random_uuid(), 'Indianapolis', true), (gen_random_uuid(), 'Oklahoma', true), (gen_random_uuid(), 'Santa Fe', true)")
    op.drop_constraint("ck_cases_valid_location", "cases", type_="check")


def downgrade() -> None:
    op.create_check_constraint(
        "ck_cases_valid_location",
        "cases",
        "location IS NULL OR location IN ('Indianapolis', 'Oklahoma', 'Santa Fe')",
    )
    op.drop_index("ix_locations_name", table_name="locations")
    op.drop_table("locations")
