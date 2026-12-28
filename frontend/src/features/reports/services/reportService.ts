
import api from "../../../lib/api";

import type {
  CasesReportFilters,
  CasesReportResponse,
  ReferralReportResponse,
} from "../types/report.types";

export const reportService = {
  async getReferralReport(filters: { start_date: string; end_date: string; clinic_id?: string[]; law_firm_id?: string[] }): Promise<ReferralReportResponse> {
    const response = await api.get<ReferralReportResponse>("/reports/referrals", { params: filters, paramsSerializer: { indexes: null } });
    return response.data;
  },
  async getCasesReport(
    filters: CasesReportFilters,
  ): Promise<CasesReportResponse> {
    const params: Record<
      string,
      string | number | string[] | boolean
    > = {
      start_date: filters.start_date,
      end_date: filters.end_date,
      page: filters.page,
      page_size: filters.page_size,
    };

    if (filters.locations.length > 0) {
      params.locations = filters.locations;
    }

    if (filters.agent_id) {
      params.agent_id = filters.agent_id;
    }

    if (filters.unassigned_only) {
      params.unassigned_only = true;
    }

    const response = await api.get<CasesReportResponse>(
      "/reports/cases",
      {
        params,
        paramsSerializer: {
          indexes: null,
        },
      },
    );

    return response.data;
  },
};
