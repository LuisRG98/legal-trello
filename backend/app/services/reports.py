
from datetime import date
from math import ceil
from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.roles import UserRole
from app.models.case import Case
from app.models.case_status import CaseStatus
from app.models.user import User
from app.models.location import Location
from app.schemas.report import (
    CasesReportResponse,
    ReportCaseItem,
    ReportSummaryItem,
)


REPORT_AGENT_ROLES = {
    UserRole.SALES.value,
    UserRole.MANAGER.value,
    UserRole.ADMIN.value,
}


def generate_cases_report(
    db: Session,
    start_date: date,
    end_date: date,
    locations: list[str] | None = None,
    agent_id: UUID | None = None,
    unassigned_only: bool = False,
    page: int = 1,
    page_size: int = 50,
    current_user: User | None = None,
) -> CasesReportResponse:
    if start_date > end_date:
        raise ValueError("Start date cannot be after end date.")

    if page < 1:
        raise ValueError("Page must be greater than or equal to 1.")

    if page_size < 1 or page_size > 500:
        raise ValueError("Page size must be between 1 and 500.")

    if agent_id is not None and unassigned_only:
        raise ValueError(
            "An individual agent report cannot be combined "
            "with the unassigned-only filter."
        )

    selected_locations = list(dict.fromkeys(locations or []))

    active_location_names = set(db.scalars(select(Location.name).where(Location.is_active.is_(True))).all())
    invalid_locations = set(selected_locations) - active_location_names

    if invalid_locations:
        raise ValueError(
            f"Invalid locations: {', '.join(sorted(invalid_locations))}"
        )

    # Validate the selected report agent.
    agent_name = None

    if agent_id is not None:
        agent = db.scalar(
            select(User).where(
                User.id == agent_id,
                User.role.in_(REPORT_AGENT_ROLES),
                User.is_active.is_(True),
            )
        )

        if agent is None:
            raise ValueError(
                "Selected agent was not found, is inactive, "
                "or cannot be used in reports."
            )

        agent_name = agent.full_name

    # The selected dates are inclusive calendar dates.
    conditions = [
        func.date(Case.created_at) >= start_date,
        func.date(Case.created_at) <= end_date,
    ]

    # An empty location list means all locations,
    # including cases without a location.
    if selected_locations:
        conditions.append(Case.location.in_(selected_locations))

    # SALES users can only report on their own assigned cases and cases
    # explicitly shared with all sales users. Enforce this server-side.
    if current_user is not None and current_user.role == UserRole.SALES:
        if agent_id is not None and agent_id != current_user.id:
            raise ValueError("Sales users can only view their own report.")
        conditions.append(
            or_(
                Case.assigned_to_id == current_user.id,
                Case.visible_to_all_sales.is_(True),
            )
        )
    elif agent_id is not None:
        conditions.append(Case.assigned_to_id == agent_id)

    # Unassigned means:
    # - no assigned user
    # - not visible to all SALES users
    if unassigned_only:
        conditions.extend(
            [
                Case.assigned_to_id.is_(None),
                Case.visible_to_all_sales.is_(False),
            ]
        )

    # ---------------------------------------------------------
    # Total cases
    # ---------------------------------------------------------

    total_cases = (
        db.scalar(
            select(func.count(Case.id)).where(*conditions)
        )
        or 0
    )

    # ---------------------------------------------------------
    # Cases grouped by status
    # ---------------------------------------------------------

    status_rows = db.execute(
        select(
            CaseStatus.code,
            CaseStatus.name,
            func.count(Case.id),
        )
        .join(Case, Case.status_id == CaseStatus.id)
        .where(*conditions)
        .group_by(
            CaseStatus.code,
            CaseStatus.name,
            CaseStatus.position,
        )
        .order_by(CaseStatus.position)
    ).all()

    statuses = [
        ReportSummaryItem(
            key=code,
            label=name,
            total=count,
        )
        for code, name, count in status_rows
    ]

    # ---------------------------------------------------------
    # Cases grouped by location
    # ---------------------------------------------------------

    location_rows = db.execute(
        select(Case.location, func.count(Case.id))
        .where(*conditions)
        .group_by(Case.location)
    ).all()

    visible_location_totals: dict[str, int] = {}
    for location_name, count in location_rows:
        # A deleted location remains stored on the case as a historical
        # snapshot, but is intentionally not exposed in reports.
        label = location_name if location_name in active_location_names else "No location"
        visible_location_totals[label] = visible_location_totals.get(label, 0) + count

    locations_summary = [
        ReportSummaryItem(
            key=name if name != "No location" else "NO_LOCATION",
            label=name,
            total=count,
        )
        for name, count in sorted(visible_location_totals.items(), key=lambda item: item[0])
    ]

    # ---------------------------------------------------------
    # Cases grouped by currently assigned user
    # ---------------------------------------------------------

    agents_summary: list[ReportSummaryItem] = []

    if agent_id is None:
        agent_rows = db.execute(
            select(
                User.id,
                User.full_name,
                func.count(Case.id),
            )
            .join(Case, Case.assigned_to_id == User.id)
            .where(
                *conditions,
                Case.assigned_to_id.is_not(None),
            )
            .group_by(User.id, User.full_name)
            .order_by(User.full_name.asc())
        ).all()

        agents_summary = [
            ReportSummaryItem(
                key=str(user_id),
                label=full_name,
                total=count,
            )
            for user_id, full_name, count in agent_rows
        ]

    # ---------------------------------------------------------
    # ALL SALES and unassigned totals
    # ---------------------------------------------------------

    all_sales_total = 0
    unassigned_total = 0

    if agent_id is None:
        all_sales_total = (
            db.scalar(
                select(func.count(Case.id)).where(
                    *conditions,
                    Case.visible_to_all_sales.is_(True),
                )
            )
            or 0
        )

        unassigned_total = (
            db.scalar(
                select(func.count(Case.id)).where(
                    *conditions,
                    Case.assigned_to_id.is_(None),
                    Case.visible_to_all_sales.is_(False),
                )
            )
            or 0
        )

        agents_summary.extend(
            [
                ReportSummaryItem(
                    key="ALL_SALES",
                    label="ALL SALES",
                    total=all_sales_total,
                ),
                ReportSummaryItem(
                    key="UNASSIGNED",
                    label="Unassigned",
                    total=unassigned_total,
                ),
            ]
        )

    # ---------------------------------------------------------
    # Detailed cases
    # ---------------------------------------------------------

    offset = (page - 1) * page_size

    case_rows = db.scalars(
        select(Case)
        .options(
            joinedload(Case.status),
            joinedload(Case.assigned_to),
        )
        .where(*conditions)
        .order_by(
            Case.created_at.desc(),
            Case.id.desc(),
        )
        .offset(offset)
        .limit(page_size)
    ).all()

    report_cases = []

    for case in case_rows:
        if case.visible_to_all_sales:
            assignment_type = "ALL_SALES"
        elif case.assigned_to_id is None:
            assignment_type = "UNASSIGNED"
        else:
            assignment_type = "AGENT"

        report_cases.append(
            ReportCaseItem(
                id=case.id,
                case_number=case.case_number,
                created_at=case.created_at,
                status_code=case.status.code,
                status_name=case.status.name,
                location=case.location if case.location in active_location_names else None,
                assigned_to_id=case.assigned_to_id,
                assigned_to_name=(
                    case.assigned_to.full_name
                    if case.assigned_to is not None
                    else None
                ),
                assignment_type=assignment_type,
            )
        )

    total_pages = (
        ceil(total_cases / page_size)
        if total_cases
        else 0
    )

    return CasesReportResponse(
        start_date=start_date,
        end_date=end_date,
        selected_locations=selected_locations,
        agent_id=agent_id,
        agent_name=agent_name,
        total_cases=total_cases,
        statuses=statuses,
        locations=locations_summary,
        agents=agents_summary,
        unassigned_total=unassigned_total,
        all_sales_total=all_sales_total,
        cases=report_cases,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
