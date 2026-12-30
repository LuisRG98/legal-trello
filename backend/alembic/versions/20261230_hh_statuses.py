"""replace legacy case statuses with the H&H workflow"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "20261230_hh_statuses"
down_revision: Union[str, Sequence[str], None] = "20261230_dynamic_locations"
branch_labels = None
depends_on = None


STATUSES = [
    ("SIGNED", "Signed", 1),
    ("DROPPED", "Dropped", 2),
    ("NOT_INTERESTED", "Not Interested", 3),
    ("OK_TO_CALL", "Ok to Call", 4),
    ("WRONG_NUMBERS", "Wrong Numbers", 5),
    ("PARKED_CAR_1_VEHICLE", "Parked Car/ 1 Vehicle", 6),
    ("BRAND_NEW_CAR", "Brand New Car", 7),
    ("HIT_AND_RUN", "Hit & Run", 8),
    ("TOO_OLD", "Too Old", 9),
    ("NO_INSURANCE", "No Insurance", 10),
]


def upgrade() -> None:
    connection = op.get_bind()
    for code, name, position in STATUSES:
        connection.execute(
            sa.text("""
                INSERT INTO case_statuses (id, code, name, position, is_active)
                VALUES (gen_random_uuid(), :code, :name, :position, true)
                ON CONFLICT (code) DO UPDATE
                SET name = EXCLUDED.name,
                    position = EXCLUDED.position,
                    is_active = true
            """),
            {"code": code, "name": name, "position": position},
        )

    # Preserve every case while moving it to the closest equivalent status.
    legacy_mapping = {
        "PENDING": "OK_TO_CALL",
        "IN_PROGRESS": "OK_TO_CALL",
        "IN_REVIEW": "OK_TO_CALL",
        "VM": "OK_TO_CALL",
        "COMPLETED": "SIGNED",
        "DROP": "DROPPED",
    }
    for old_code, new_code in legacy_mapping.items():
        connection.execute(
            sa.text("""
                UPDATE cases
                SET status_id = (
                    SELECT id FROM case_statuses WHERE code = :new_code
                )
                WHERE status_id IN (
                    SELECT id FROM case_statuses WHERE code = :old_code
                )
            """),
            {"old_code": old_code, "new_code": new_code},
        )

    # Remove old catalog rows only after all cases have been remapped.
    connection.execute(sa.text("""
        DELETE FROM case_statuses
        WHERE code NOT IN (
            'SIGNED', 'DROPPED', 'NOT_INTERESTED', 'OK_TO_CALL',
            'WRONG_NUMBERS', 'PARKED_CAR_1_VEHICLE', 'BRAND_NEW_CAR',
            'HIT_AND_RUN', 'TOO_OLD', 'NO_INSURANCE'
        )
    """))


def downgrade() -> None:
    # A reverse mapping would lose distinctions between the new statuses.
    # Keep case data intact and restore the previous catalog conservatively.
    connection = op.get_bind()
    old_statuses = [
        ("PENDING", "Pending", 1),
        ("IN_PROGRESS", "In Progress", 2),
        ("IN_REVIEW", "In Review", 3),
        ("COMPLETED", "Completed", 4),
        ("DROP", "Drop", 5),
        ("HIT_AND_RUN", "Hit & Run", 6),
        ("VM", "VM", 7),
        ("NOT_INTERESTED", "Not interested", 8),
    ]
    for code, name, position in old_statuses:
        connection.execute(
            sa.text("""
                INSERT INTO case_statuses (id, code, name, position, is_active)
                VALUES (gen_random_uuid(), :code, :name, :position, true)
                ON CONFLICT (code) DO NOTHING
            """),
            {"code": code, "name": name, "position": position},
        )
