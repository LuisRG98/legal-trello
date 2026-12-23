
export interface DocumentSearchAssignee {
  full_name: string;
  nickname: string;
  role: string;
}

export interface DocumentSearchCase {
  id: string;
  case_number: string;
  location: string | null;
  status_code: string;
  assigned_to: DocumentSearchAssignee | null;
}

export interface DocumentSearchItem {
  id: string;
  original_filename: string;
  uploaded_at: string;
  case: DocumentSearchCase;
}

export interface DocumentSearchResponse {
  items: DocumentSearchItem[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}
