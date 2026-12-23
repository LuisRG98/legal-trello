
from math import ceil

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, require_roles
from app.core.roles import UserRole
from app.db.database import get_db
from app.models.case import Case
from app.models.case_document import CaseDocument
from app.models.user import User
from app.schemas.document_search import DocumentSearchResponse
from app.services.cases import get_role_value


router = APIRouter(
    prefix="/documents",
    tags=["Document Search"],
)


@router.get(
    "/search",
    response_model=DocumentSearchResponse,
    dependencies=[
        Depends(
            require_roles(
                UserRole.ADMIN.value,
                UserRole.MANAGER.value,
            )
        )
    ],
)
def search_documents(
    q: str = Query(
        ...,
        min_length=2,
        max_length=255,
        description="Search by full or partial document filename.",
    ),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentSearchResponse:
    """
    Search uploaded PDF documents by partial filename.

    Only ADMIN and MANAGER users can use this endpoint.
    Results include the current information of the associated case.
    """

    role = get_role_value(current_user)

    if role not in {
        UserRole.ADMIN.value,
        UserRole.MANAGER.value,
    }:
        raise HTTPException(
            status_code=403,
            detail="Only MANAGER and ADMIN can search documents.",
        )

    search_term = q.strip()

    if len(search_term) < 2:
        raise HTTPException(
            status_code=422,
            detail="Enter at least 2 characters to search.",
        )

    search_pattern = f"%{search_term}%"

    filters = or_(
        CaseDocument.original_filename.ilike(search_pattern),
        CaseDocument.normalized_filename.ilike(search_pattern),
    )

    count_statement = (
        select(func.count(CaseDocument.id))
        .join(Case, CaseDocument.case_id == Case.id)
        .where(filters)
    )

    total = db.scalar(count_statement) or 0

    statement = (
        select(CaseDocument)
        .join(Case, CaseDocument.case_id == Case.id)
        .options(
            joinedload(CaseDocument.case).joinedload(Case.status),
            joinedload(CaseDocument.case).joinedload(Case.assigned_to),
        )
        .where(filters)
        .order_by(
            CaseDocument.uploaded_at.desc(),
            CaseDocument.id.desc(),
        )
        .offset((page - 1) * page_size)
        .limit(page_size)
    )

    documents = list(db.scalars(statement).unique().all())

    items = []

    for document in documents:
        case = document.case

        items.append({
            "id": document.id,
            "original_filename": document.original_filename,
            "uploaded_at": document.uploaded_at,
            "case": {
                "id": case.id,
                "case_number": case.case_number,
                "location": case.location,
                "status_code": case.status.code,
                "assigned_to": (
                    {
                        "full_name": case.assigned_to.full_name,
                        "nickname": case.assigned_to.nickname,
                        "role": case.assigned_to.role,
                    }
                    if case.assigned_to
                    else None
                ),
            },
        })

    return DocumentSearchResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=ceil(total / page_size) if total else 0,
    )
