"""create organizations table"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261120_create_organizations"
down_revision: Union[str, Sequence[str], None] = "e3a91c7b2d40"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "organizations",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("type", sa.String(length=30), nullable=False),
        sa.Column("nombre", sa.String(length=255), nullable=False),
        sa.Column("correo", sa.String(length=255), nullable=True),
        sa.Column("direccion", sa.String(length=500), nullable=False),
        sa.Column("numero", sa.String(length=50), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_organizations_type", "organizations", ["type"])


def downgrade() -> None:
    op.drop_index("ix_organizations_type", table_name="organizations")
    op.drop_table("organizations")
