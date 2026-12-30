
from math import ceil
from uuid import UUID

from fastapi import (
    APIRouter,
    Body,
    Depends,
    HTTPException,
    Query,
    status,
)
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, require_roles
from app.core.roles import UserRole
from app.db.database import get_db
from app.models.case import Case
from app.models.case_status import CaseStatus
from app.models.user import User
from app.models.location import Location
from app.schemas.case import (
    CaseBulkAssignmentUpdate,
    CaseBulkAssignmentResponse,
    CaseBulkDeleteRequest,
    CaseDeleteResponse,
    CaseAssigneeRead,
    CaseAssignmentUpdate,
    CaseCreate,
    CaseListItem,
    CaseListResponse,
    CaseRead,
    CaseStatusUpdate,
)
from app.services.cases import (
    assign_case,
    assign_cases,
    create_case,
    delete_cases,
    get_role_value,
    get_visible_case_or_none,
    update_case_status,
)
from app.schemas.activity import CaseActivityListResponse
from app.services.activity import get_case_activities

router = APIRouter(prefix="/cases", tags=["Cases"])


@router.get("", response_model=CaseListResponse)
def list_cases(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    status_code: str | None = Query(default=None, min_length=1, max_length=50),
    case_number: str | None = Query(default=None, min_length=1, max_length=20),
    assigned_to_id: UUID | None = Query(default=None),
    assigned_to_role: str | None = Query(
        default=None,
        pattern="^(SALES|MANAGER|ADMIN)$",
    ),
    unassigned_only: bool = Query(default=False),
    my_cases: bool = Query(default=False),
    location: str | None = Query(default=None, max_length=50),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CaseListResponse:

    role = get_role_value(current_user)

    allowed_roles = {
        UserRole.SALES.value,
        UserRole.MANAGER.value,
        UserRole.ADMIN.value,
    }

    if role not in allowed_roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not allowed to view cases.",
        )

    is_sales = role == UserRole.SALES.value
    is_manager_or_admin = role in {
        UserRole.MANAGER.value,
        UserRole.ADMIN.value,
    }

    if my_cases and not is_manager_or_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only MANAGER and ADMIN can use the my-cases filter.",
        )

    if my_cases and (
        assigned_to_id is not None
        or assigned_to_role is not None
        or unassigned_only
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="My cases cannot be combined with other assignment filters.",
        )

    if not is_manager_or_admin and (
        assigned_to_role is not None or unassigned_only
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only MANAGER and ADMIN can use assignment filters.",
        )

    if assigned_to_id is not None and not is_manager_or_admin:
        if not is_sales or assigned_to_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only view cases assigned to yourself.",
            )

    if assigned_to_role and unassigned_only:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Role filter cannot be combined with unassigned filter.",
        )

    if assigned_to_id and unassigned_only:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="User filter cannot be combined with unassigned filter.",
        )

    active_location_names = set(
        db.scalars(
            select(Location.name).where(Location.is_active.is_(True))
        ).all()
    )

    if location and location not in active_location_names:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="The selected location does not exist or is inactive.",
        )

    conditions = []

    # SALES sees individually assigned cases and cases shared with ALL.
    if is_sales:
        conditions.append(
            or_(
                Case.assigned_to_id == current_user.id,
                Case.visible_to_all_sales.is_(True),
            )
        )

    # Manager/admin "My cases" means individually assigned to themselves.
    elif my_cases:
        conditions.append(
            Case.assigned_to_id == current_user.id
        )

    if status_code:
        normalized_status = status_code.strip().upper()
        conditions.append(
            Case.status.has(CaseStatus.code == normalized_status)
        )

    if case_number:
        conditions.append(
            Case.case_number.ilike(f"%{case_number.strip()}%")
        )

    if location:
        conditions.append(Case.location == location)

    if is_manager_or_admin:
        if assigned_to_id is not None:
            conditions.append(
                Case.assigned_to_id == assigned_to_id
            )

        if assigned_to_role is not None:
            conditions.append(
                Case.assigned_to.has(User.role == assigned_to_role)
            )

        if unassigned_only:
            conditions.extend([
                Case.assigned_to_id.is_(None),
                Case.visible_to_all_sales.is_(False),
            ])

    statement = (
        select(Case)
        .options(
            joinedload(Case.status),
            joinedload(Case.assigned_to),
        )
        .where(*conditions)
    )

    count_statement = (
        select(func.count(Case.id))
        .where(*conditions)
    )

    total = db.scalar(count_statement) or 0

    offset = (page - 1) * page_size

    cases = db.scalars(
        statement
        .order_by(Case.created_at.desc(), Case.id.desc())
        .offset(offset)
        .limit(page_size)
    ).all()

    total_pages = ceil(total / page_size) if total else 0

    items = [
        CaseListItem(
            id=case.id,
            case_number=case.case_number,
            status_id=case.status_id,
            status_code=case.status.code,
            assigned_to_id=case.assigned_to_id,
            assigned_to=(
                CaseAssigneeRead.model_validate(case.assigned_to)
                if case.assigned_to is not None
                else None
            ),
            # Deleted locations remain stored as historical snapshots but are
            # intentionally not exposed in the case interface.
            location=(case.location if case.location in active_location_names else None),
            visible_to_all_sales=case.visible_to_all_sales,
            created_by_id=case.created_by_id,
            created_at=case.created_at,
            updated_at=case.updated_at,
            completed_at=case.completed_at,
        )
        for case in cases
    ]

    return CaseListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=total_pages,
    )


# =========================================================
# BULK ASSIGNMENT (MANAGER / ADMIN)
# =========================================================

@router.patch(
    "/bulk-assignment",
    response_model=CaseBulkAssignmentResponse,
    dependencies=[
        Depends(
            require_roles(
                UserRole.MANAGER.value,
                UserRole.ADMIN.value,
            )
        )
    ],
)
def bulk_change_case_assignment(
    payload: CaseBulkAssignmentUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CaseBulkAssignmentResponse:
    try:
        updated_count = assign_cases(
            db=db,
            case_ids=payload.case_ids,
            assigned_to_id=payload.assigned_to_id,
            visible_to_all_sales=payload.visible_to_all_sales,
            actor=current_user,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    return CaseBulkAssignmentResponse(
        updated_count=updated_count
    )


# =========================================================
# DELETE CASES (ADMIN ONLY)
# =========================================================

@router.post(
    "/bulk-delete",
    response_model=CaseDeleteResponse,
    dependencies=[Depends(require_roles(UserRole.ADMIN.value))],
)
def delete_cases_endpoint(
    payload: CaseBulkDeleteRequest,
    db: Session = Depends(get_db),
) -> CaseDeleteResponse:
    try:
        deleted_count = delete_cases(
            db=db,
            case_ids=payload.case_ids,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    return CaseDeleteResponse(deleted_count=deleted_count)


@router.delete(
    "/{case_id}",
    response_model=CaseDeleteResponse,
    dependencies=[Depends(require_roles(UserRole.ADMIN.value))],
)
def delete_case_endpoint(
    case_id: UUID,
    db: Session = Depends(get_db),
) -> CaseDeleteResponse:
    try:
        deleted_count = delete_cases(
            db=db,
            case_ids=[case_id],
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    return CaseDeleteResponse(deleted_count=deleted_count)


# =========================================================
# GET CASE BY ID
# =========================================================

@router.get("/{case_id}", response_model=CaseRead)
def get_case(
    case_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Case:
    case = get_visible_case_or_none(
        db=db,
        case_id=case_id,
        current_user=current_user,
    )

    if case is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Case not found.",
        )

    return case


# =========================================================
# CREATE CASE
# =========================================================

@router.post(
    "",
    response_model=CaseRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[
        Depends(
            require_roles(
                UserRole.MANAGER.value,
                UserRole.ADMIN.value,
            )
        )
    ],
)
def create_case_endpoint(
    payload: CaseCreate = Body(default=CaseCreate()),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Case:
    try:
        return create_case(
            db=db,
            current_user=current_user,
            location=payload.location,
        )
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The case could not be created because of a database conflict.",
        ) from None
    except ValueError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc


# =========================================================
# UPDATE CASE STATUS
# =========================================================

@router.patch(
    "/{case_id}/status",
    response_model=CaseRead,
    dependencies=[
        Depends(
            require_roles(
                UserRole.MANAGER.value,
                UserRole.ADMIN.value,
                UserRole.SALES.value,
            )
        )
    ],
)
def change_case_status(
    case_id: UUID,
    payload: CaseStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Case:
    case = get_visible_case_or_none(
        db=db,
        case_id=case_id,
        current_user=current_user,
    )

    if case is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Case not found.",
        )

    try:
        return update_case_status(
            db=db,
            case=case,
            status_code=payload.status_code,
            actor=current_user,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc


# =========================================================
# ASSIGN OR UNASSIGN ONE CASE
# =========================================================

@router.patch(
    "/{case_id}/assignment",
    response_model=CaseRead,
    dependencies=[
        Depends(
            require_roles(
                UserRole.MANAGER.value,
                UserRole.ADMIN.value,
            )
        )
    ],
)
def change_case_assignment(
    case_id: UUID,
    payload: CaseAssignmentUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Case:
    case = db.get(Case, case_id)

    if case is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Case not found.",
        )

    try:
        return assign_case(
            db=db,
            case=case,
            assigned_to_id=payload.assigned_to_id,
            visible_to_all_sales=payload.visible_to_all_sales,
            actor=current_user,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc


# =========================================================
# GET CASE ACTIVITY HISTORY
# =========================================================

@router.get(
    "/{case_id}/activities",
    response_model=CaseActivityListResponse,
)
def list_case_activities(
    case_id: UUID,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CaseActivityListResponse:
    case = get_visible_case_or_none(
        db=db,
        case_id=case_id,
        current_user=current_user,
    )

    if case is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Case not found.",
        )

    activities, total = get_case_activities(
        db=db,
        case_id=case_id,
        skip=skip,
        limit=limit,
    )

    return CaseActivityListResponse(
        items=activities,
        total=total,
        skip=skip,
        limit=limit,
    )
