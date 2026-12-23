
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  ChevronDown,
  Filter,
  Trash2,
  Upload,
} from "lucide-react";

import { useAuth } from "../../auth/hooks/useAuth";

import CaseFilters from "../components/CaseFilters";
import CaseTable from "../components/CaseTable";
import DocumentViewer from "../components/DocumentViewer";
import PDFUpload from "../components/PDFUpload";
import BulkCaseAssignment from "../components/BulkCaseAssignment";
import BulkCaseLocation from "../components/BulkCaseLocation";
import { AdminCaseFilters } from "../components/AdminCaseFilters";

import { caseService } from "../services/caseService";

import {
  useCases,
  useUpdateCaseStatus,
} from "../hooks/useCases";

import type {
  CaseFilters as CaseFiltersType,
  CaseStatus,
  CaseLocation,
  CaseListItem,
} from "../types/case.types";

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];
const MAX_SELECTION = 100;

export default function CasesPage() {
  const { user } = useAuth();

  const isManagerOrAdmin =
    user?.role === "MANAGER" ||
    user?.role === "ADMIN";

  const canDeleteCases = user?.role === "ADMIN";

  const [caseNumber, setCaseNumber] = useState("");
  const [status, setStatus] = useState<CaseStatus | "">("");
  const [location, setLocation] = useState<CaseLocation | "">("");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [selectedCaseIds, setSelectedCaseIds] = useState<string[]>([]);

  // Keep the complete selected case for the PDF viewer.
  const [selectedCase, setSelectedCase] =
    useState<CaseListItem | null>(null);

  const [assignmentFilters, setAssignmentFilters] =
    useState<CaseFiltersType>({});

  const [myCasesOnly, setMyCasesOnly] = useState(false);

  const queryFilters: CaseFiltersType = {
    page,
    page_size: pageSize,
    case_number: caseNumber.trim() || undefined,
    status_code: status || undefined,
    location: location || undefined,
    my_cases: myCasesOnly ? true : undefined,

    ...(isManagerOrAdmin && !myCasesOnly
      ? assignmentFilters
      : {}),
  };

  const casesQuery = useCases(queryFilters);
  const queryClient = useQueryClient();

  const updateStatusMutation = useUpdateCaseStatus();

  const deleteCaseMutation = useMutation({
    mutationFn: caseService.deleteCase,
    onSuccess: async () => {
      setSelectedCaseIds([]);
      setPage(1);

      await queryClient.invalidateQueries({
        queryKey: ["cases"],
      });
    },
  });

  const deleteCasesMutation = useMutation({
    mutationFn: caseService.deleteCases,
    onSuccess: async () => {
      setSelectedCaseIds([]);
      setPage(1);

      await queryClient.invalidateQueries({
        queryKey: ["cases"],
      });
    },
  });

  function clearSelection() {
    setSelectedCaseIds([]);
  }

  function resetFilters() {
    setCaseNumber("");
    setStatus("");
    setLocation("");
    setAssignmentFilters({});
    setMyCasesOnly(false);
    setSelectedCaseIds([]);
    setPage(1);
  }

  function handleStatusChange(
    caseId: string,
    newStatus: CaseStatus,
  ) {
    updateStatusMutation.mutate(
      {
        caseId,
        payload: {
          status_code: newStatus,
        },
      },
      {
        onSuccess: () => {
          // Keep the status displayed in the open PDF viewer synchronized.
          setSelectedCase((current) => {
            if (!current || current.id !== caseId) {
              return current;
            }

            return {
              ...current,
              status_code: newStatus,
            };
          });
        },
      },
    );
  }

  function handleToggleCase(caseId: string) {
    setSelectedCaseIds((current) => {
      if (current.includes(caseId)) {
        return current.filter((id) => id !== caseId);
      }

      if (current.length >= MAX_SELECTION) {
        window.alert(
          `You can select a maximum of ${MAX_SELECTION} cases at once.`,
        );
        return current;
      }

      return [...current, caseId];
    });
  }

  function handleToggleAllCases(checked: boolean) {
    const visibleIds =
      casesQuery.data?.items.map((item) => item.id) ?? [];

    setSelectedCaseIds((current) => {
      if (!checked) {
        return current.filter(
          (id) => !visibleIds.includes(id),
        );
      }

      const combined = new Set([
        ...current,
        ...visibleIds,
      ]);

      if (combined.size > MAX_SELECTION) {
        window.alert(
          `You can select a maximum of ${MAX_SELECTION} cases at once.`,
        );

        return current;
      }

      return Array.from(combined);
    });
  }

  function handleDeleteCase(
    caseId: string,
    caseNumberValue: string,
  ) {
    const confirmed = window.confirm(
      `Delete case ${caseNumberValue}? Its documents, comments, and activity will also be deleted. This cannot be undone.`,
    );

    if (confirmed) {
      deleteCaseMutation.mutate(caseId);
    }
  }

  function handleDeleteSelectedCases() {
    if (selectedCaseIds.length === 0) return;

    const confirmed = window.confirm(
      `Delete ${selectedCaseIds.length} selected case(s)? Their documents, comments, and activity will also be deleted. This cannot be undone.`,
    );

    if (confirmed) {
      deleteCasesMutation.mutate(selectedCaseIds);
    }
  }

  const total = casesQuery.data?.total ?? 0;
  const pages = casesQuery.data?.pages ?? 0;

  const firstItem =
    total === 0 ? 0 : (page - 1) * pageSize + 1;

  const lastItem = Math.min(page * pageSize, total);

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Cases
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage documents, locations, assignments and case status.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Total cases
            </p>

            <p className="text-lg font-bold text-slate-800">
              {casesQuery.isLoading ? "—" : total}
            </p>
          </div>

          {canDeleteCases && selectedCaseIds.length > 0 && (
            <button
              type="button"
              onClick={handleDeleteSelectedCases}
              disabled={
                deleteCasesMutation.isPending ||
                deleteCaseMutation.isPending
              }
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              <Trash2 size={16} />
              Delete ({selectedCaseIds.length})
            </button>
          )}
        </div>
      </header>

      {/* Upload section */}
      {isManagerOrAdmin && (
        <details className="group overflow-visible rounded-xl border border-slate-200 bg-white">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                <Upload size={18} />
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Upload documents
                </p>

                <p className="text-xs text-slate-500">
                  Create new cases from PDF files.
                </p>
              </div>
            </div>

            <ChevronDown
              size={18}
              className="text-slate-400 transition-transform group-open:rotate-180"
            />
          </summary>

          <div className="border-t border-slate-100 p-4">
            <PDFUpload />
          </div>
        </details>
      )}

      {/* Filters */}
      <details
        className="group rounded-xl border border-slate-200 bg-white"
        open
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
              <Filter size={18} />
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-800">
                Search and filters
              </p>

              <p className="text-xs text-slate-500">
                Filter cases by number, status, location and assignment.
              </p>
            </div>
          </div>

          <ChevronDown
            size={18}
            className="text-slate-400 transition-transform group-open:rotate-180"
          />
        </summary>

        <div className="space-y-4 border-t border-slate-100 p-4">
          <CaseFilters
            caseNumber={caseNumber}
            status={status}
            location={location}
            onCaseNumberChange={(value) => {
              setCaseNumber(value);
              setPage(1);
              clearSelection();
            }}
            onStatusChange={(value) => {
              setStatus(value);
              setPage(1);
              clearSelection();
            }}
            onLocationChange={(value) => {
              setLocation(value);
              setPage(1);
              clearSelection();
            }}
          />

          {isManagerOrAdmin && (
            <>
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={myCasesOnly}
                  onChange={(event) => {
                    const checked = event.target.checked;

                    setMyCasesOnly(checked);

                    if (checked) {
                      setAssignmentFilters({});
                    }

                    setPage(1);
                    clearSelection();
                  }}
                  className="h-4 w-4 rounded border-slate-300"
                />

                Only my cases
              </label>

              {!myCasesOnly && (
                <AdminCaseFilters
                  filters={assignmentFilters}
                  onChange={(newFilters) => {
                    setAssignmentFilters(newFilters);
                    setPage(1);
                    clearSelection();
                  }}
                />
              )}
            </>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-blue-600 hover:text-blue-800"
            >
              Clear all filters
            </button>
          </div>
        </div>
      </details>

      {/* Bulk actions */}
      {isManagerOrAdmin && selectedCaseIds.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5">
            <p className="text-sm font-semibold text-blue-900">
              {selectedCaseIds.length} case(s) selected
            </p>

            <button
              type="button"
              onClick={clearSelection}
              className="text-xs font-medium text-blue-700 hover:text-blue-900"
            >
              Clear selection
            </button>
          </div>

          <BulkCaseLocation
            caseIds={selectedCaseIds}
            onComplete={clearSelection}
          />

          <BulkCaseAssignment
            caseIds={selectedCaseIds}
            onComplete={clearSelection}
          />
        </div>
      )}

      {/* Errors */}
      {(updateStatusMutation.isError ||
        deleteCaseMutation.isError ||
        deleteCasesMutation.isError) && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          One or more operations could not be completed. Please try again.
        </div>
      )}

      {/* Results header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">
            Case results
          </h2>

          <p className="text-xs text-slate-500">
            {casesQuery.isLoading
              ? "Loading cases..."
              : `Showing ${firstItem}–${lastItem} of ${total} cases`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="case-page-size"
            className="text-xs text-slate-500"
          >
            Rows per page
          </label>

          <select
            id="case-page-size"
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value));
              setPage(1);
              clearSelection();
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-500"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Loading */}
      {casesQuery.isLoading && (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Loading cases...
        </div>
      )}

      {/* Query error */}
      {casesQuery.isError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700"
        >
          Could not load cases. Please refresh the page or try again.
        </div>
      )}

      {/* Table */}
      {casesQuery.data && (
        <>
          <CaseTable
            cases={casesQuery.data.items}
            canManageAssignments={isManagerOrAdmin}
            canChangeLocation={isManagerOrAdmin}
            canUpdateStatus={Boolean(user)}
            canSelectCases={isManagerOrAdmin}
            canDeleteCases={canDeleteCases}
            selectedCaseIds={selectedCaseIds}
            onToggleCase={handleToggleCase}
            onToggleAllCases={handleToggleAllCases}
            onDeleteCase={handleDeleteCase}
            isDeleting={
              deleteCaseMutation.isPending ||
              deleteCasesMutation.isPending
            }
            onViewDocuments={(caseId) => {
              const caseItem = casesQuery.data.items.find(
                (item) => item.id === caseId,
              );

              if (caseItem) {
                setSelectedCase(caseItem);
              }
            }}
            onStatusChange={handleStatusChange}
            updatingCaseId={
              updateStatusMutation.isPending
                ? updateStatusMutation.variables?.caseId
                : undefined
            }
          />

          {/* Pagination */}
          <footer className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-xs text-slate-500">
              Page {page} of {Math.max(pages, 1)}
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || casesQuery.isFetching}
                onClick={() => {
                  setPage((current) => current - 1);
                  clearSelection();
                }}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <button
                type="button"
                disabled={
                  page >= pages ||
                  casesQuery.isFetching
                }
                onClick={() => {
                  setPage((current) => current + 1);
                  clearSelection();
                }}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </footer>
        </>
      )}

      {/* Document viewer */}
      {selectedCase && user && (
        <DocumentViewer
          caseId={selectedCase.id}
          caseNumber={selectedCase.case_number}
          currentStatus={selectedCase.status_code}
          onStatusChange={handleStatusChange}
          isUpdatingStatus={
            updateStatusMutation.isPending &&
            updateStatusMutation.variables?.caseId === selectedCase.id
          }
          currentUserId={user.id}
          currentUserRole={user.role}
          onClose={() => setSelectedCase(null)}
        />
      )}
    </div>
  );
}
