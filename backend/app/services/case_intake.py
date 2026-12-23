
from datetime import date
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.case import Case
from app.models.case_intake import CaseIntake
from app.models.case_activity import CaseActivity
from app.schemas.case_intake import CaseIntakeUpdate


def serialize_values(values: dict) -> dict:
    return {
        key: value.isoformat() if isinstance(value, date) else value
        for key, value in values.items()
    }


def get_case_intake(
    db: Session,
    case_id: UUID,
) -> CaseIntake | None:
    return db.scalar(
        select(CaseIntake).where(
            CaseIntake.case_id == case_id
        )
    )


def save_case_intake(
    db: Session,
    *,
    case: Case,
    actor_id: UUID,
    payload: CaseIntakeUpdate,
) -> CaseIntake:
    values = payload.model_dump()
    serialized_values = serialize_values(values)

    intake = get_case_intake(db, case.id)

    if intake is None:
        intake = CaseIntake(
            case_id=case.id,
            **values,
        )
        db.add(intake)

        db.add(
            CaseActivity(
                case_id=case.id,
                actor_id=actor_id,
                action="CASE_INTAKE_CREATED",
                old_value=None,
                new_value=serialized_values,
            )
        )
    else:
        old_values = {
            field: getattr(intake, field)
            for field in values
        }
        old_values = serialize_values(old_values)

        if old_values != serialized_values:
            for field, value in values.items():
                setattr(intake, field, value)

            db.add(
                CaseActivity(
                    case_id=case.id,
                    actor_id=actor_id,
                    action="CASE_INTAKE_UPDATED",
                    old_value=old_values,
                    new_value=serialized_values,
                )
            )

    db.commit()
    db.refresh(intake)

    return intake
