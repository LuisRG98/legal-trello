
export type ReportLocation =
  | "Indianapolis"
  | "Oklahoma"
  | "Santa Fe";

export type AssignmentType =
  | "AGENT"
  | "ALL_SALES"
  | "UNASSIGNED";

export interface ReportSummaryItem {
  key: string;
  label: string;
  total: number;
}

export interface ReportCaseItem {
  id: string;
  case_number: string;
  created_at: string;
  status_code: string;
  status_name: string;
  location: string | null;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  assignment_type: AssignmentType;
}

export interface CasesReportResponse {
  start_date: string;
  end_date: string;
  selected_locations: string[];
  agent_id: string | null;
  agent_name: string | null;
  total_cases: number;
  statuses: ReportSummaryItem[];
  locations: ReportSummaryItem[];
  agents: ReportSummaryItem[];
  unassigned_total: number;
  all_sales_total: number;
  cases: ReportCaseItem[];
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ReferralReportItem { case_id: string; case_number: string; client_name: string | null; clinic_name: string | null; law_firm_name: string | null; date: string; }
export interface ReferralReportResponse { total: number; items: ReferralReportItem[]; }

export interface CasesReportFilters {
  start_date: string;
  end_date: string;
  locations: ReportLocation[];
  agent_id?: string;
  unassigned_only?: boolean;
  page: number;
  page_size: number;
}
