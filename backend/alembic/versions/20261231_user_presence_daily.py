"""add user presence tracking and daily activity summaries"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "20261231_user_presence_daily"
down_revision: Union[str, Sequence[str], None] = "20261230_dynamic_locations"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("last_activity_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "users",
        sa.Column("last_heartbeat_at", sa.DateTime(timezone=True), nullable=True),
    )

    op.create_table(
        "user_presence_daily",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("activity_date", sa.Date(), nullable=False),
        sa.Column("online_seconds", sa.Integer(), server_default="0", nullable=False),
        sa.Column("away_seconds", sa.Integer(), server_default="0", nullable=False),
        sa.Column("absent_seconds", sa.Integer(), server_default="0", nullable=False),
        sa.Column("sessions_count", sa.Integer(), server_default="0", nullable=False),
        sa.Column("first_seen_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_seen_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "activity_date", name="uq_user_presence_daily_user_date"),
    )
    op.create_index("ix_user_presence_daily_user_id", "user_presence_daily", ["user_id"])
    op.create_index("ix_user_presence_daily_activity_date", "user_presence_daily", ["activity_date"])


def downgrade() -> None:
    op.drop_index("ix_user_presence_daily_activity_date", table_name="user_presence_daily")
    op.drop_index("ix_user_presence_daily_user_id", table_name="user_presence_daily")
    op.drop_table("user_presence_daily")
    op.drop_column("users", "last_heartbeat_at")
    op.drop_column("users", "last_activity_at")
