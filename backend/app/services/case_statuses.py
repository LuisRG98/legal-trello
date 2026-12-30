from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.case_status import CaseStatus


DEFAULT_STATUSES = [
    {
        "code": "SIGNED",
        "name": "Signed",
        "position": 1
    },
    {
        "code": "DROPPED",
        "name": "Dropped",
        "position": 2
    },
    {
        "code": "NOT_INTERESTED",
        "name": "Not Interested",
        "position": 3
    },
    {
        "code": "OK_TO_CALL",
        "name": "Ok to Call",
        "position": 4
    },
    {
        "code": "WRONG_NUMBERS",
        "name": "Wrong Numbers",
        "position": 5
    },
    {
        "code": "PARKED_CAR_1_VEHICLE",
        "name": "Parked Car/ 1 Vehicle",
        "position": 6
    },
    {
        "code": "BRAND_NEW_CAR",
        "name": "Brand New Car",
        "position": 7
    },
    {
        "code": "HIT_AND_RUN",
        "name": "Hit & Run",
        "position": 8
    },
    {
        "code": "TOO_OLD",
        "name": "Too Old",
        "position": 9
    },
    {
        "code": "NO_INSURANCE",
        "name": "No Insurance",
        "position": 10
    }
]


def initialize_case_statuses(db: Session) -> None:
    """Ensure the current H&H status catalog exists without reviving legacy statuses."""
    try:
        existing = {
            item.code: item
            for item in db.scalars(select(CaseStatus)).all()
        }
        for data in DEFAULT_STATUSES:
            item = existing.get(data["code"])
            if item is None:
                db.add(CaseStatus(**data, is_active=True))
            else:
                item.name = data["name"]
                item.position = data["position"]
                item.is_active = True

        db.commit()
    except Exception:
        db.rollback()
        raise
