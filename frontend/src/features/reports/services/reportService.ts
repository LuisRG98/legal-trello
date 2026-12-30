import api from "../../../lib/api";

import type {
  CasesReportFilters,
  CasesReportResponse,
  ReferralReportResponse,
} from "../types/report.types";

type ReferralFilters = {
  start_date: string;
  end_date: string;
  clinic_id?: string[];
  law_firm_id?: string[];
};

function downloadBlob(data: Blob, filename: string): void {
  const url = window.URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

function serializeCasesFilters(filters: CasesReportFilters) {
  const params: Record<string, string | number | string[] | boolean> = {
    start_date: filters.start_date,
    end_date: filters.end_date,
  };
  if (filters.locations.length) params.locations = filters.locations;
  if (filters.agent_id) params.agent_id = filters.agent_id;
  if (filters.unassigned_only) params.unassigned_only = true;
  return params;
}

export const reportService = {
  async getReferralReport(filters: ReferralFilters): Promise<ReferralReportResponse> {
    const response = await api.get<ReferralReportResponse>("/reports/referrals", {
      params: filters,
      paramsSerializer: { indexes: null },
    });
    return response.data;
  },

  async exportReferralReport(filters: ReferralFilters): Promise<void> {
    const response = await api.get<Blob>("/reports/referrals/export.xlsx", {
      params: filters,
      paramsSerializer: { indexes: null },
      responseType: "blob",
    });
    downloadBlob(response.data, `referral-report-${filters.start_date}-to-${filters.end_date}.xlsx`);
  },

  async getCasesReport(filters: CasesReportFilters): Promise<CasesReportResponse> {
    const response = await api.get<CasesReportResponse>("/reports/cases", {
      params: { ...serializeCasesFilters(filters), page: filters.page, page_size: filters.page_size },
      paramsSerializer: { indexes: null },
    });
    return response.data;
  },


  async getAllCasesReport(filters: CasesReportFilters): Promise<CasesReportResponse> {
    const pageSize = 500;
    const firstPage = await this.getCasesReport({
      ...filters,
      page: 1,
      page_size: pageSize,
    });

    const allCases = [...firstPage.cases];
    for (let page = 2; page <= firstPage.total_pages; page += 1) {
      const result = await this.getCasesReport({
        ...filters,
        page,
        page_size: pageSize,
      });
      allCases.push(...result.cases);
    }

    return {
      ...firstPage,
      cases: allCases,
      page: 1,
      page_size: allCases.length || pageSize,
      total_pages: 1,
    };
  },

  async exportCasesReport(filters: CasesReportFilters): Promise<void> {
    const response = await api.get<Blob>("/reports/cases/export.xlsx", {
      params: serializeCasesFilters(filters),
      paramsSerializer: { indexes: null },
      responseType: "blob",
    });
    downloadBlob(response.data, `cases-report-${filters.start_date}-to-${filters.end_date}.xlsx`);
  },
};
