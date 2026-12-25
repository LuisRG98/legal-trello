import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  ChevronDown,
  Filter,
  Trash2,
} from "lucide-react";

import { useAuth } from "../../auth/hooks/useAuth";

import "../components/operations-dock.css";

import CaseFilters from "../components/CaseFilters";
import CaseQueue from "../components/CaseQueue";
import CaseWorkspace from "../components/CaseWorkspace";
import CaseDock from "../components/CaseDock";
import CaseUploadDrawer from "../components/CaseUploadDrawer";
import DocumentViewer from "../components/DocumentViewer";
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

  // Active case detail (what the workspace/dock/viewer act on). Kept
  // strictly separate from the bulk selection checkboxes.
  const [activeCaseId, setActiveCaseId] = useState<string | null>(
    null,
  );

  // Fallback snapshot so the workspace survives paging/filtering that
  // removes the active row from the current page.
  const [activeCaseSnapshot, setActiveCaseSnapshot] =
    useState<CaseListItem | null>(null);

  // undefined = closed; null = open at the document picker.
  const [viewerDocumentId, setViewerDocumentId] = useState<
    string | null | undefined
  >(undefined);
  const [uploadOpen, setUploadOpen] = useState(false);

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

  // Prefer the fresh list item; fall back to the snapshot when the
  // active case is not on the current page.
  const activeCase =
    casesQuery.data?.items.find(
      (item) => item.id === activeCaseId,
    ) ?? activeCaseSnapshot;

  const deleteCaseMutation = useMutation({
    mutationFn: caseService.deleteCase,
    onSuccess: async (_, caseId) => {
      setSelectedCaseIds([]);
      setPage(1);

      if (activeCaseId === caseId) {
        setActiveCaseId(null);
        setActiveCaseSnapshot(null);
        setViewerDocumentId(undefined);
      }

      await queryClient.invalidateQueries({
        queryKey: ["cases"],
      });
    },
  });

  const deleteCasesMutation = useMutation({
    mutationFn: caseService.deleteCases,
    onSuccess: async (_, caseIds) => {
      setSelectedCaseIds([]);
      setPage(1);

      if (activeCaseId && caseIds.includes(activeCaseId)) {
        setActiveCaseId(null);
        setActiveCaseSnapshot(null);
        setViewerDocumentId(undefined);
      }

      await queryClient.invalidateQueries({
        queryKey: ["cases"],
      });
    },
  });

  function clearSelection() {
    setSelectedCaseIds([]);
  }

  function activateCase(item: CaseListItem) {
    setActiveCaseId(item.id);
    setActiveCaseSnapshot(item);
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
    if (
      activeCase?.id === caseId &&
      activeCase.status_code === newStatus
    ) {
      return;
    }

    updateStatusMutation.mutate(
      {
        caseId,
        payload: {
          status_code: newStatus,
        },
      },
      {
        onSuccess: () => {
          // Keep the active case snapshot synchronized; the list item
          // refreshes through the query invalidation.
          setActiveCaseSnapshot((current) => {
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
          <h1 className="text-2xl font-bold tracking-tight text-[var(--mc-text)]">
            Cases
          </h1>

          <p className="mt-1 text-sm text-[var(--mc-muted)]">
            Manage documents, locations, assignments and case status.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel)] px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--mc-muted)]">
              Total cases
            </p>

            <p className="text-lg font-bold text-[var(--mc-text)]">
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
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--mc-action)] px-3 py-2.5 text-sm font-semibold text-[var(--mc-action-ink)] hover:brightness-105 disabled:opacity-50"
            >
              <Trash2 size={16} />
              Delete ({selectedCaseIds.length})
            </button>
          )}
        </div>
      </header>

      {/* Upload drawer (stays mounted so pending uploads and their
          results survive opening and closing). */}
      {isManagerOrAdmin && (
        <CaseUploadDrawer
          open={uploadOpen}
          onRequestClose={() => setUploadOpen(false)}
        />
      )}

      {/* Filters */}
      <details
        className="group rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)]"
        open
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--mc-panel-2)]">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-[var(--mc-panel-2)] p-2 text-[var(--mc-muted)]">
              <Filter size={18} />
            </div>

            <div>
              <p className="text-sm font-semibold text-[var(--mc-text)]">
                Search and filters
              </p>

              <p className="text-xs text-[var(--mc-muted)]">
                Filter cases by number, status, location and assignment.
              </p>
            </div>
          </div>

          <ChevronDown
            size={18}
            className="text-[var(--mc-muted)] transition-transform group-open:rotate-180"
          />
        </summary>

        <div className="space-y-4 border-t border-[var(--mc-line)] p-4 mc-fade-in">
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
              <label className="inline-flex items-center gap-2 text-sm text-[var(--mc-muted)]">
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
                  className="h-4 w-4 rounded border-[var(--mc-line)] accent-[var(--mc-accent)]"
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
              className="text-xs font-medium text-[var(--mc-accent)] hover:text-[var(--mc-text)]"
            >
              Clear all filters
            </button>
          </div>
        </div>
      </details>

      {/* Bulk actions */}
      {isManagerOrAdmin && selectedCaseIds.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--mc-line)] bg-[var(--mc-active)] px-4 py-2.5">
            <p className="text-sm font-semibold text-[var(--mc-text)]">
              {selectedCaseIds.length} case(s) selected
            </p>

            <button
              type="button"
              onClick={clearSelection}
              className="text-xs font-medium text-[var(--mc-accent)] hover:text-[var(--mc-text)]"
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
          className="rounded-lg border border-[var(--mc-action)]/30 bg-[var(--mc-action)]/10 px-4 py-3 text-sm text-[var(--mc-action)]"
        >
          One or more operations could not be completed. Please try again.
        </div>
      )}

      {/* Results header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--mc-text)]">
            Case results
          </h2>

          <p className="text-xs text-[var(--mc-muted)]">
            {casesQuery.isLoading
              ? "Loading cases..."
              : `Showing ${firstItem}–${lastItem} of ${total} cases`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="case-page-size"
            className="text-xs text-[var(--mc-muted)]"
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
            className="rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel)] px-3 py-2 text-xs font-medium text-[var(--mc-muted)] outline-none focus:border-[var(--mc-accent)]"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Split queue + case workspace */}
      <div className="ops-split mc-fade-in">
        <CaseQueue
          cases={casesQuery.data?.items ?? []}
          total={total}
          isLoading={casesQuery.isLoading}
          isError={casesQuery.isError}
          canSelectCases={isManagerOrAdmin}
          selectedCaseIds={selectedCaseIds}
          activeCaseId={activeCaseId}
          onToggleCase={handleToggleCase}
          onToggleAllCases={handleToggleAllCases}
          onActivateCase={activateCase}
        />

        {activeCase && user ? (
          <CaseWorkspace
            key={activeCase.id}
            caseItem={activeCase}
            currentUserId={user.id}
            currentUserRole={user.role}
            canManageAssignments={isManagerOrAdmin}
            canChangeLocation={isManagerOrAdmin}
            canDeleteCases={canDeleteCases}
            isDeleting={
              deleteCaseMutation.isPending ||
              deleteCasesMutation.isPending
            }
            onDeleteCase={handleDeleteCase}
            onOpenDocuments={setViewerDocumentId}
          />
        ) : (
          <div className="rounded-xl border border-dashed border-[var(--mc-line)] bg-[var(--mc-panel)] px-6 py-14 text-center">
            <h2 className="text-sm font-semibold text-[var(--mc-text)]">
              No case selected
            </h2>

            <p className="mt-1 text-sm text-[var(--mc-muted)]">
              Select a case from the intake queue to open its detail,
              comments, and documents.
            </p>
          </div>
        )}
      </div>

      {/* Persistent case tools dock */}
      {user && (
        <CaseDock
          activeCase={activeCase}
          canUpdateStatus={Boolean(user)}
          canUpload={isManagerOrAdmin}
          isUpdatingStatus={
            updateStatusMutation.isPending &&
            updateStatusMutation.variables?.caseId ===
              activeCase?.id
          }
          onStatusChange={handleStatusChange}
          onOpenDocuments={() => setViewerDocumentId(null)}
          onOpenUpload={() => setUploadOpen(true)}
        />
      )}

      {/* Pagination */}
      {casesQuery.data && (
        <footer className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)] px-4 py-3">
          <p className="text-xs text-[var(--mc-muted)]">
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
              className="rounded-lg border border-[var(--mc-line)] px-3 py-2 text-xs font-medium text-[var(--mc-muted)] hover:bg-[var(--mc-panel-2)] disabled:cursor-not-allowed disabled:opacity-40"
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
              className="rounded-lg border border-[var(--mc-line)] px-3 py-2 text-xs font-medium text-[var(--mc-muted)] hover:bg-[var(--mc-panel-2)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </footer>
      )}

      {/* Document viewer (owned by the shared viewer contract; the
          workspace here owns comments/intake/activity, so the shared
          panels are disabled while the workspace stays mounted). */}
      {viewerDocumentId !== undefined && activeCase && user && (
        <DocumentViewer
          key={activeCase.id}
          caseId={activeCase.id}
          caseNumber={activeCase.case_number}
          currentStatus={activeCase.status_code}
          onStatusChange={handleStatusChange}
          isUpdatingStatus={
            updateStatusMutation.isPending &&
            updateStatusMutation.variables?.caseId === activeCase.id
          }
          currentUserId={user.id}
          currentUserRole={user.role}
          casePanels={false}
          initialDocumentId={viewerDocumentId ?? undefined}
          onClose={() => setViewerDocumentId(undefined)}
        />
      )}
    </div>
  );
}
