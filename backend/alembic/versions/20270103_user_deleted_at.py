"""add soft deletion marker to users

Revision ID: 20270103_user_deleted_at
Revises: 20270102_merge_presence_statuses
Create Date: 2027-01-03
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "20270103_user_deleted_at"
down_revision: Union[str, Sequence[str], None] = "20270102_merge_presence_statuses"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_users_deleted_at", "users", ["deleted_at"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_users_deleted_at", table_name="users")
    op.drop_column("users", "deleted_at")
