import api from "../../../lib/api";

import type {
  CasesReportFilters,
  CasesReportResponse,
} from "../types/report.types";

export const reportService = {
  async getCasesReport(
    filters: CasesReportFilters,
  ): Promise<CasesReportResponse> {
    const params: Record<string, string | number | string[]> = {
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

    const response = await api.get<CasesReportResponse>(
      "/reports/cases",
      {
        params,
        // Envía las ubicaciones como parámetros repetidos:
        // locations=Indianapolis&locations=Oklahoma
        paramsSerializer: {
          indexes: null,
        },
      },
    );

    return response.data;
  },
};