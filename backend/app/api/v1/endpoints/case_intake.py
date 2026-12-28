
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.core.roles import UserRole
from app.db.database import get_db
from app.models.user import User
from app.schemas.case_intake import (
    CaseIntakeRead,
    CaseIntakeUpdate,
)
from app.services.cases import get_visible_case_or_none
from app.services.case_intake import (
    get_case_intake,
    save_case_intake,
)


router = APIRouter(
    prefix="/cases",
    tags=["Case Intake"],
)

intake_permissions = [
    Depends(
        require_roles(
            UserRole.MANAGER.value,
            UserRole.ADMIN.value,
        )
    )
]


@router.get(
    "/{case_id}/intake",
    response_model=CaseIntakeRead,
    dependencies=intake_permissions,
)
def read_case_intake(
    case_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    case = get_visible_case_or_none(
        db=db,
        case_id=case_id,
        current_user=current_user,
    )

    if case is None:
        raise HTTPException(
            status_code=404,
            detail="Case not found.",
        )

    intake = get_case_intake(db, case_id)

    if intake is None:
        return CaseIntakeRead(
            case_id=case_id,
        )

    return intake


@router.put(
    "/{case_id}/intake",
    response_model=CaseIntakeRead,
    dependencies=intake_permissions,
)
def update_case_intake(
    case_id: UUID,
    payload: CaseIntakeUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    case = get_visible_case_or_none(
        db=db,
        case_id=case_id,
        current_user=current_user,
    )

    if case is None:
        raise HTTPException(
            status_code=404,
            detail="Case not found.",
        )

    try:
        return save_case_intake(
            db=db,
            case=case,
            actor_id=current_user.id,
            payload=payload,
        )
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception:
        db.rollback()
        raise
