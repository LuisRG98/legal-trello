"""merge H&H statuses and user presence migration branches"""

from typing import Sequence, Union

revision: str = "20270102_merge_presence_statuses"
down_revision: Union[str, Sequence[str], None] = (
    "20261230_hh_statuses",
    "20261231_user_presence_daily",
)
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Both parent revisions contain independent schema/data changes.
    pass


def downgrade() -> None:
    # Keep the merge point reversible without undoing either parent revision.
    pass
