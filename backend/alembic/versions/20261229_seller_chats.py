"""add permanent private seller conversations and per-staff read receipts"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "20261229_seller_chats"
down_revision: Union[str, Sequence[str], None] = "20261121_intake_orgs"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "seller_chat_messages",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("seller_id", sa.Uuid(), nullable=False),
        sa.Column("author_id", sa.Uuid(), nullable=False),
        sa.Column("author_name", sa.String(length=150), nullable=False),
        sa.Column("author_role", sa.String(length=20), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["seller_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["author_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_seller_chat_messages_seller_id", "seller_chat_messages", ["seller_id"])
    op.create_index("ix_seller_chat_messages_seller_created", "seller_chat_messages", ["seller_id", "created_at"])

    op.create_table(
        "seller_chat_reads",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("seller_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("last_read_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["seller_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("seller_id", "user_id", name="uq_seller_chat_reads_seller_user"),
    )
    op.create_index("ix_seller_chat_reads_seller_id", "seller_chat_reads", ["seller_id"])
    op.create_index("ix_seller_chat_reads_user_id", "seller_chat_reads", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_seller_chat_reads_user_id", table_name="seller_chat_reads")
    op.drop_index("ix_seller_chat_reads_seller_id", table_name="seller_chat_reads")
    op.drop_table("seller_chat_reads")
    op.drop_index("ix_seller_chat_messages_seller_created", table_name="seller_chat_messages")
    op.drop_index("ix_seller_chat_messages_seller_id", table_name="seller_chat_messages")
    op.drop_table("seller_chat_messages")
