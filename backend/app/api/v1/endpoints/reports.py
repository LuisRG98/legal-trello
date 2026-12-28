
from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.roles import UserRole
from app.db.database import get_db
from app.schemas.report import CasesReportResponse, ReferralReportResponse, ReferralReportItem
from app.models.case import Case
from app.models.case_intake import CaseIntake
from app.models.organization import Organization
from sqlalchemy import select, or_
from app.services.reports import generate_cases_report

router = APIRouter(
    prefix="/reports",
    tags=["Reports"],
)


@router.get("/referrals", response_model=ReferralReportResponse, dependencies=[Depends(require_roles(UserRole.ADMIN.value, UserRole.MANAGER.value))])
def get_referral_report(
    start_date: date = Query(...),
    end_date: date = Query(...),
    clinic_id: list[UUID] | None = Query(default=None),
    law_firm_id: list[UUID] | None = Query(default=None),
    db: Session = Depends(get_db),
):
    query = (select(Case, CaseIntake, Organization)
        .join(CaseIntake, CaseIntake.case_id == Case.id)
        .outerjoin(Organization, or_(Organization.id == CaseIntake.clinic_id, Organization.id == CaseIntake.law_firm_id))
        .where(Case.created_at >= start_date, Case.created_at <= end_date)
        .order_by(Case.created_at.desc()))
    if clinic_id: query = query.where(CaseIntake.clinic_id.in_(clinic_id))
    if law_firm_id: query = query.where(CaseIntake.law_firm_id.in_(law_firm_id))
    rows = db.execute(query).all()
    items = []
    for case, intake, _ in rows:
        clinic = db.get(Organization, intake.clinic_id) if intake.clinic_id else None
        firm = db.get(Organization, intake.law_firm_id) if intake.law_firm_id else None
        items.append(ReferralReportItem(case_id=case.id, case_number=case.case_number, client_name=intake.client_ph, clinic_name=clinic.nombre if clinic else None, law_firm_name=firm.nombre if firm else None, date=case.created_at.date()))
    return ReferralReportResponse(total=len(items), items=items)


@router.get(
    "/cases",
    response_model=CasesReportResponse,
    dependencies=[Depends(require_roles(UserRole.ADMIN.value, UserRole.MANAGER.value))],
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
