
from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.roles import UserRole
from app.db.database import get_db
from app.schemas.report import CasesReportResponse
from app.services.reports import generate_cases_report

router = APIRouter(
    prefix="/reports",
    tags=["Reports"],
)


@router.get(
    "/cases",
    response_model=CasesReportResponse,
    dependencies=[
        Depends(
            require_roles(
                UserRole.ADMIN.value,
                UserRole.MANAGER.value,
            )
        )
    ],
)
def get_cases_report(
    start_date: date = Query(...),
    end_date: date = Query(...),
    locations: list[str] | None = Query(default=None),
    agent_id: UUID | None = Query(default=None),
    unassigned_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=500),
    db: Session = Depends(get_db),
) -> CasesReportResponse:
    try:
        return generate_cases_report(
            db=db,
            start_date=start_date,
            end_date=end_date,
            locations=locations,
            agent_id=agent_id,
            unassigned_only=unassigned_only,
            page=page,
            page_size=page_size,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
