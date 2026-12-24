"""allow assigning organizations to case intake"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261121_intake_orgs"
down_revision: Union[str, Sequence[str], None] = "20261120_create_organizations"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("case_intakes", sa.Column("clinic_id", sa.Uuid(), nullable=True))
    op.add_column("case_intakes", sa.Column("law_firm_id", sa.Uuid(), nullable=True))
    op.create_index("ix_case_intakes_clinic_id", "case_intakes", ["clinic_id"])
    op.create_index("ix_case_intakes_law_firm_id", "case_intakes", ["law_firm_id"])
    op.create_foreign_key("fk_case_intakes_clinic_id", "case_intakes", "organizations", ["clinic_id"], ["id"], ondelete="SET NULL")
    op.create_foreign_key("fk_case_intakes_law_firm_id", "case_intakes", "organizations", ["law_firm_id"], ["id"], ondelete="SET NULL")


def downgrade() -> None:
    op.drop_constraint("fk_case_intakes_law_firm_id", "case_intakes", type_="foreignkey")
    op.drop_constraint("fk_case_intakes_clinic_id", "case_intakes", type_="foreignkey")
    op.drop_index("ix_case_intakes_law_firm_id", table_name="case_intakes")
    op.drop_index("ix_case_intakes_clinic_id", table_name="case_intakes")
    op.drop_column("case_intakes", "law_firm_id")
    op.drop_column("case_intakes", "clinic_id")
