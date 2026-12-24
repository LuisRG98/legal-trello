from datetime import date, datetime
from typing import Literal
from uuid import UUID
from pydantic import BaseModel, ConfigDict
ReportLocation = Literal["Indianapolis", "Oklahoma", "Santa Fe"]
class ReportSummaryItem(BaseModel):
    key: str
    label: str
    total: int
class ReportCaseItem(BaseModel):
    id: UUID
    case_number: str
    created_at: datetime
    status_code: str
    status_name: str
    location: str | None
    assigned_to_id: UUID | None
    assigned_to_name: str | None
    assignment_type: Literal["AGENT", "ALL_SALES", "UNASSIGNED"]
class CasesReportResponse(BaseModel):
    start_date: date
    end_date: date
    selected_locations: list[str]
    agent_id: UUID | None
    agent_name: str | None
    total_cases: int
    statuses: list[ReportSummaryItem]
    locations: list[ReportSummaryItem]
    agents: list[ReportSummaryItem]
    unassigned_total: int
    all_sales_total: int
    cases: list[ReportCaseItem]
    page: int
    page_size: int
    total_pages: int
    model_config = ConfigDict(from_attributes=True)
class ReferralReportItem(BaseModel):
    case_id: UUID
    case_number: str
    client_name: str | None
    clinic_name: str | None
    law_firm_name: str | None
    date: date
class ReferralReportResponse(BaseModel):
    total: int
    items: list[ReferralReportItem]
