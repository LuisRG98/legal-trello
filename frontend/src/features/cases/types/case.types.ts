export type CaseStatus =
  | "SIGNED"
  | "DROPPED"
  | "NOT_INTERESTED"
  | "OK_TO_CALL"
  | "WRONG_NUMBERS"
  | "PARKED_CAR_1_VEHICLE"
  | "BRAND_NEW_CAR"
  | "HIT_AND_RUN"
  | "TOO_OLD"
  | "NO_INSURANCE";

export type CaseLocation = string;

export type UserRole = "SALES" | "MANAGER" | "ADMIN";

export interface CaseAssignee {
  id: string;
  full_name: string;
  nickname: string;
  role: UserRole;
}

export interface CaseListItem {
  id: string;
  case_number: string;
  status_id: string;
  status_code: CaseStatus;
  assigned_to_id: string | null;
  assigned_to: CaseAssignee | null;
  location: CaseLocation | null;
  visible_to_all_sales: boolean;
  created_by_id: string;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface CaseListResponse {
  items: CaseListItem[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface CaseStatusUpdate {
  status_code: CaseStatus;
}

export interface CaseAssignmentUpdate {
  assigned_to_id: string | null;
  visible_to_all_sales: boolean;
}

export interface CaseBulkAssignmentUpdate {
  case_ids: string[];
  assigned_to_id: string | null;
  visible_to_all_sales: boolean;
}

export interface CaseBulkAssignmentResponse {
  updated_count: number;
}

export interface DocumentRead {
  id: string;
  case_id: string;
  original_filename: string;
  content_type: string;
  file_size: number;
  uploaded_by_id: string;
  uploaded_at: string;
}

export interface PDFUploadItemResult {
  filename: string;
  case_number: string | null;
  success: boolean;
  message: string;
}

export interface PDFUploadResponse {
  results: PDFUploadItemResult[];
  total: number;
  succeeded: number;
  failed: number;
}

export interface CaseFilters {
  page?: number;
  page_size?: number;
  case_number?: string;
  status_code?: CaseStatus;
  assigned_to_id?: string;
  assigned_to_role?: UserRole;
  unassigned_only?: boolean;
  my_cases?: boolean;
  location?: CaseLocation;
}

export interface Assignee {
  id: string;
  full_name: string;
  nickname: string;
  email: string;
  role: UserRole;
}

export interface CaseLocationUpdate {
  location: CaseLocation | null;
}

export interface CaseBulkLocationUpdate {
  case_ids: string[];
  location: CaseLocation | null;
}

export interface CaseBulkLocationResponse {
  updated_count: number;
}
