import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { caseService } from "../services/caseService";

import type {
  CaseFilters,
  CaseStatusUpdate,
  CaseAssignmentUpdate,
  CaseBulkAssignmentUpdate,
  CaseLocationUpdate,
  CaseBulkLocationUpdate,
} from "../types/case.types";

import { activityKeys } from "./useCaseActivities";

export const caseKeys = {
  all: ["cases"] as const,

  lists: () => [...caseKeys.all, "list"] as const,

  list: (filters: CaseFilters) =>
    [...caseKeys.lists(), filters] as const,

  documents: (caseId: string) =>
    ["documents", caseId] as const,
};

export function useCases(filters: CaseFilters = {}) {
  return useQuery({
    queryKey: caseKeys.list(filters),
    queryFn: () => caseService.getCases(filters),
    staleTime: 30_000,
    retry: 1,
  });
}

export function useCaseDocuments(caseId: string | null) {
  return useQuery({
    queryKey: caseKeys.documents(caseId ?? ""),
    queryFn: () => caseService.getDocuments(caseId!),
    enabled: Boolean(caseId),
  });
}

export function useUpdateCaseStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      caseId,
      payload,
    }: {
      caseId: string;
      payload: CaseStatusUpdate;
    }) => caseService.updateStatus(caseId, payload),

    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: caseKeys.all,
        }),
        queryClient.invalidateQueries({
          queryKey: activityKeys.case(variables.caseId),
        }),
      ]);
    },
  });
}

export function useUploadPDFs() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      files,
      location,
    }: {
      files: File[];
      location: import("../types/case.types").CaseLocation | null;
    }) => caseService.uploadPDFs(files, location),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: caseKeys.all,
      });
    },
  });
}

export function useUpdateCaseAssignment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      caseId,
      payload,
    }: {
      caseId: string;
      payload: CaseAssignmentUpdate;
    }) => caseService.updateAssignment(caseId, payload),

    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: caseKeys.all,
        }),
        queryClient.invalidateQueries({
          queryKey: activityKeys.case(variables.caseId),
        }),
      ]);
    },
  });
}

export function useBulkUpdateCaseAssignment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CaseBulkAssignmentUpdate) =>
      caseService.bulkUpdateAssignment(payload),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: caseKeys.all,
      });
    },
  });
}

export function useUpdateCaseLocation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      caseId,
      payload,
    }: {
      caseId: string;
      payload: CaseLocationUpdate;
    }) => caseService.updateLocation(caseId, payload),

    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: caseKeys.all,
        }),
        queryClient.invalidateQueries({
          queryKey: activityKeys.case(variables.caseId),
        }),
      ]);
    },
  });
}

export function useBulkUpdateCaseLocation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CaseBulkLocationUpdate) =>
      caseService.bulkUpdateLocation(payload),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: caseKeys.all,
      });
    },
  });
}
