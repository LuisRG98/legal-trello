
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, require_roles
from app.core.roles import UserRole
from app.db.database import get_db
from app.models.case import Case
from app.models.user import User
from app.schemas.case import CaseRead
from app.schemas.case_location import (
    CaseLocationUpdate,
    CaseBulkLocationUpdate,
    CaseBulkLocationResponse,
)
from app.services.case_locations import (
    update_case_location,
    update_cases_location,
)


router = APIRouter(
    prefix="/cases",
    tags=["Case Locations"],
)


MANAGER_ADMIN = [
    UserRole.MANAGER.value,
    UserRole.ADMIN.value,
]


@router.patch(
    "/bulk-location",
    response_model=CaseBulkLocationResponse,
    dependencies=[
        Depends(require_roles(*MANAGER_ADMIN))
    ],
)
def bulk_update_location(
    payload: CaseBulkLocationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CaseBulkLocationResponse:

    try:
        updated_count = update_cases_location(
            db=db,
            case_ids=payload.case_ids,
            location=payload.location,
            actor=current_user,
        )

        return CaseBulkLocationResponse(
            updated_count=updated_count,
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc


@router.patch(
    "/{case_id}/location",
    response_model=CaseRead,
    dependencies=[
        Depends(require_roles(*MANAGER_ADMIN))
    ],
)
def update_location(
    case_id: UUID,
    payload: CaseLocationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Case:

    case = db.scalar(
        select(Case)
        .options(
            joinedload(Case.status),
            joinedload(Case.assigned_to),
        )
        .where(Case.id == case_id)
    )

    if case is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Case not found.",
        )

    try:
        return update_case_location(
            db=db,
            case=case,
            location=payload.location,
            actor=current_user,
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
