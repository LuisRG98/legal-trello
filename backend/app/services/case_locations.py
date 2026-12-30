
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.case import Case
from app.models.user import User
from app.models.location import Location
from app.services.activity import record_case_activity


def validate_location(db: Session, location: str | None) -> None:
    if location is None:
        return
    active_location = db.scalar(
        select(Location).where(
            Location.name == location,
            Location.is_active.is_(True),
        )
    )
    if active_location is None:
        raise ValueError("The selected location does not exist or is inactive.")


def update_case_location(
    db: Session,
    case: Case,
    location: str | None,
    actor: User,
) -> Case:
    validate_location(db, location)

    if case.location == location:
        return case

    old_location = case.location

    try:
        record_case_activity(
            db,
            case_id=case.id,
            actor_id=actor.id,
            action="LOCATION_CHANGED",
            old_value={
                "location": old_location,
            },
            new_value={
                "location": location,
            },
        )

        case.location = location

        db.commit()
        db.refresh(case)

        return case

    except Exception:
        db.rollback()
        raise


def update_cases_location(
    db: Session,
    case_ids: list[UUID],
    location: str | None,
    actor: User,
) -> int:
    validate_location(db, location)

    unique_ids = list(dict.fromkeys(case_ids))

    if not unique_ids:
        raise ValueError("At least one case must be selected.")

    if len(unique_ids) > 100:
        raise ValueError("A maximum of 100 cases can be updated at once.")

    cases = list(
        db.scalars(
            select(Case).where(
                Case.id.in_(unique_ids)
            )
        ).all()
    )

    if len(cases) != len(unique_ids):
        raise ValueError(
            "One or more selected cases could not be found."
        )

    updated_count = 0

    try:
        for case in cases:
            if case.location == location:
                continue

            old_location = case.location

            record_case_activity(
                db,
                case_id=case.id,
                actor_id=actor.id,
                action="LOCATION_CHANGED",
                old_value={
                    "location": old_location,
                },
                new_value={
                    "location": location,
                },
            )

            case.location = location
            updated_count += 1

        db.commit()

        return updated_count

    except Exception:
        db.rollback()
        raise
