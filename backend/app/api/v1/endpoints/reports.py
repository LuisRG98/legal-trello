from datetime import date, datetime, time, timedelta, timezone
from io import BytesIO
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.core.roles import UserRole
from app.db.database import get_db
from app.models.case import Case
from app.models.case_intake import CaseIntake
from app.models.organization import Organization
from app.models.user import User
from app.schemas.report import (
    CasesReportResponse,
    ReferralReportItem,
    ReferralReportResponse,
)
from app.services.reports import generate_cases_report

router = APIRouter(prefix="/reports", tags=["Reports"])
REPORT_ROLES = [Depends(require_roles(UserRole.ADMIN.value, UserRole.MANAGER.value, UserRole.SALES.value))]
XLSX_MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


def _style_workbook(workbook: Workbook) -> None:
    header_fill = PatternFill("solid", fgColor="17365D")
    for sheet in workbook.worksheets:
        sheet.freeze_panes = "A2"
        sheet.auto_filter.ref = sheet.dimensions
        for cell in sheet[1]:
            cell.fill = header_fill
            cell.font = Font(color="FFFFFF", bold=True)
            cell.alignment = Alignment(vertical="center")
        sheet.row_dimensions[1].height = 24
        for column in sheet.columns:
            letter = get_column_letter(column[0].column)
            width = max((len(str(cell.value or "")) for cell in column), default=10)
            sheet.column_dimensions[letter].width = min(max(width + 3, 13), 42)


def _download(workbook: Workbook, filename: str) -> StreamingResponse:
    _style_workbook(workbook)
    buffer = BytesIO()
    workbook.save(buffer)
    buffer.seek(0)
    return StreamingResponse(
        buffer,
        media_type=XLSX_MEDIA_TYPE,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/referrals", response_model=ReferralReportResponse, dependencies=REPORT_ROLES)
def get_referral_report(
    start_date: date = Query(...),
    end_date: date = Query(...),
    clinic_id: list[UUID] | None = Query(default=None),
    law_firm_id: list[UUID] | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if start_date > end_date:
        raise HTTPException(status_code=422, detail="Start date cannot be after end date.")
    start_at = datetime.combine(start_date, time.min, tzinfo=timezone.utc)
    end_at = datetime.combine(end_date + timedelta(days=1), time.min, tzinfo=timezone.utc)
    query = (
        select(Case, CaseIntake)
        .join(CaseIntake, CaseIntake.case_id == Case.id)
        .where(Case.created_at >= start_at, Case.created_at < end_at)
        .order_by(Case.created_at.desc())
    )
    if current_user.role == UserRole.SALES:
        query = query.where(or_(Case.assigned_to_id == current_user.id, Case.visible_to_all_sales.is_(True)))
    if clinic_id:
        query = query.where(CaseIntake.clinic_id.in_(clinic_id))
    if law_firm_id:
        query = query.where(CaseIntake.law_firm_id.in_(law_firm_id))
    rows = db.execute(query).all()
    items = []
    for case, intake in rows:
        clinic = db.get(Organization, intake.clinic_id) if intake.clinic_id else None
        firm = db.get(Organization, intake.law_firm_id) if intake.law_firm_id else None
        items.append(ReferralReportItem(
            case_id=case.id,
            case_number=case.case_number,
            client_name=intake.client_ph,
            clinic_name=clinic.nombre if clinic else None,
            law_firm_name=firm.nombre if firm else None,
            date=case.created_at.date(),
        ))
    return ReferralReportResponse(total=len(items), items=items)


@router.get("/referrals/export.xlsx", dependencies=REPORT_ROLES)
def export_referral_report(
    start_date: date = Query(...),
    end_date: date = Query(...),
    clinic_id: list[UUID] | None = Query(default=None),
    law_firm_id: list[UUID] | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    report = get_referral_report(start_date, end_date, clinic_id, law_firm_id, current_user, db)
    workbook = Workbook()
    sheet = workbook.active
    sheet.title = "Referral report"
    sheet.append(["Case", "Client", "Clinic", "Law firm", "Date"])
    for item in report.items:
        sheet.append([item.case_number, item.client_name or "", item.clinic_name or "",
                      item.law_firm_name or "", item.date])
    return _download(workbook, f"referral-report-{start_date}-to-{end_date}.xlsx")


@router.get("/cases", response_model=CasesReportResponse, dependencies=REPORT_ROLES)
def get_cases_report(
    start_date: date = Query(...),
    end_date: date = Query(...),
    locations: list[str] | None = Query(default=None),
    agent_id: UUID | None = Query(default=None),
    unassigned_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=500),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CasesReportResponse:
    try:
        return generate_cases_report(
            db=db, start_date=start_date, end_date=end_date, locations=locations,
            agent_id=agent_id, unassigned_only=unassigned_only,
            page=page, page_size=page_size, current_user=current_user,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.get("/cases/export.xlsx", dependencies=REPORT_ROLES)
def export_cases_report(
    start_date: date = Query(...),
    end_date: date = Query(...),
    locations: list[str] | None = Query(default=None),
    agent_id: UUID | None = Query(default=None),
    unassigned_only: bool = Query(default=False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        first_page = generate_cases_report(
            db, start_date, end_date, locations, agent_id, unassigned_only,
            page=1, page_size=500, current_user=current_user,
        )
        workbook = Workbook()
        detail = workbook.active
        detail.title = "Cases"
        detail.append(["Case number", "Created", "Status", "Location", "Assigned to"])
        for item in first_page.cases:
            assigned_to = (
                "ALL SALES"
                if item.assignment_type == "ALL_SALES"
                else item.assigned_to_name or "Unassigned"
            )
            detail.append([
                item.case_number,
                item.created_at.replace(tzinfo=None),
                item.status_name,
                item.location or "No location",
                assigned_to,
            ])
        for page_number in range(2, first_page.total_pages + 1):
            page = generate_cases_report(
                db, start_date, end_date, locations, agent_id, unassigned_only,
                page=page_number, page_size=500, current_user=current_user,
            )
            for item in page.cases:
                assigned_to = (
                    "ALL SALES"
                    if item.assignment_type == "ALL_SALES"
                    else item.assigned_to_name or "Unassigned"
                )
                detail.append([
                    item.case_number,
                    item.created_at.replace(tzinfo=None),
                    item.status_name,
                    item.location or "No location",
                    assigned_to,
                ])
        summary = workbook.create_sheet("Summary")
        summary.append(["Metric", "Total"])
        summary.append(["Total cases", first_page.total_cases])
        summary.append(["Unassigned", first_page.unassigned_total])
        summary.append(["Visible to all sales", first_page.all_sales_total])
        summary.append([])
        summary.append(["Status", "Total"])
        for item in first_page.statuses:
            summary.append([item.label, item.total])
        summary.append([])
        summary.append(["Location", "Total"])
        for item in first_page.locations:
            summary.append([item.label, item.total])
        return _download(workbook, f"cases-report-{start_date}-to-{end_date}.xlsx")
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
