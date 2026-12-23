
import api from "../../../lib/api";

import type {
  CaseFilters,
  CaseListResponse,
  CaseStatusUpdate,
  CaseAssignmentUpdate,
  CaseBulkAssignmentUpdate,
  CaseBulkAssignmentResponse,
  DocumentRead,
  PDFUploadResponse,
  CaseListItem,
  CaseLocation,
  CaseLocationUpdate,
  CaseBulkLocationUpdate,
  CaseBulkLocationResponse,
} from "../types/case.types";

import type {
  CaseIntake,
  CaseIntakePayload,
} from "../types/case-intake.types";

export const caseService = {
  async getCases(
    filters: CaseFilters = {},
  ): Promise<CaseListResponse> {
    const response = await api.get<CaseListResponse>(
      "/cases",
      { params: filters },
    );

    return response.data;
  },

  async getDocuments(caseId: string): Promise<DocumentRead[]> {
    const response = await api.get<DocumentRead[]>(
      `/documents/case/${caseId}`,
    );

    return response.data;
  },

  async updateStatus(
    caseId: string,
    payload: CaseStatusUpdate,
  ) {
    const response = await api.patch(
      `/cases/${caseId}/status`,
      payload,
    );

    return response.data;
  },

  async updateAssignment(
    caseId: string,
    payload: CaseAssignmentUpdate,
  ): Promise<CaseListItem> {
    const response = await api.patch<CaseListItem>(
      `/cases/${caseId}/assignment`,
      {
        assigned_to_id: payload.assigned_to_id,
        visible_to_all_sales: payload.visible_to_all_sales,
      },
    );

    return response.data;
  },

  async bulkUpdateAssignment(
    payload: CaseBulkAssignmentUpdate,
  ): Promise<CaseBulkAssignmentResponse> {
    const response = await api.patch<CaseBulkAssignmentResponse>(
      "/cases/bulk-assignment",
      payload,
    );

    return response.data;
  },

  async uploadPDFs(
    files: File[],
    location: CaseLocation | null,
  ): Promise<PDFUploadResponse> {
    const formData = new FormData();

    files.forEach((file) => {
      formData.append("files", file);
    });

    if (location) {
      formData.append("location", location);
    }

    const response = await api.post<PDFUploadResponse>(
      "/documents/upload",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        timeout: 120000,
      },
    );

    return response.data;
  },

  async viewDocument(documentId: string): Promise<Blob> {
    const response = await api.get<Blob>(
      `/documents/${documentId}/view`,
      { responseType: "blob" },
    );

    return response.data;
  },

  async deleteCase(caseId: string): Promise<void> {
    await api.delete(`/cases/${caseId}`);
  },

  async deleteCases(
    caseIds: string[],
  ): Promise<{ deleted_count: number }> {
    const response = await api.post<{ deleted_count: number }>(
      "/cases/bulk-delete",
      { case_ids: caseIds },
    );

    return response.data;
  },

  async updateLocation(
    caseId: string,
    payload: CaseLocationUpdate,
  ): Promise<CaseListItem> {
    const response = await api.patch<CaseListItem>(
      `/cases/${caseId}/location`,
      payload,
    );

    return response.data;
  },

  async bulkUpdateLocation(
    payload: CaseBulkLocationUpdate,
  ): Promise<CaseBulkLocationResponse> {
    const response = await api.patch<CaseBulkLocationResponse>(
      "/cases/bulk-location",
      payload,
    );

    return response.data;
  },

  // INTAKE

  async getIntake(caseId: string): Promise<CaseIntake> {
    const response = await api.get<CaseIntake>(
      `/cases/${caseId}/intake`,
    );

    return response.data;
  },

  async saveIntake(
    caseId: string,
    payload: CaseIntakePayload,
  ): Promise<CaseIntake> {
    const response = await api.put<CaseIntake>(
      `/cases/${caseId}/intake`,
      payload,
    );

    return response.data;
  },
};
