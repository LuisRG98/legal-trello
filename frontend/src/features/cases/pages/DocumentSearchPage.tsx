
import { useEffect, useState } from "react";
import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  Search,
  FileText,
  MapPin,
  CalendarDays,
  UserRound,
  LoaderCircle,
  X,
  FolderOpen,
} from "lucide-react";

import { useAuth } from "../../auth/hooks/useAuth";

import DocumentViewer from "../components/DocumentViewer";

import { documentSearchService } from "../services/documentSearchService";

import { useUpdateCaseStatus } from "../hooks/useCases";

import type { CaseStatus } from "../types/case.types";

import type {
  DocumentSearchItem,
} from "../types/document-search.types";

const statusLabels: Record<string, string> = {
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  IN_REVIEW: "In Review",
  COMPLETED: "Completed",
  DROP: "Drop",
  HIT_AND_RUN: "Hit & Run",
  VM: "VM",
  NOT_INTERESTED: "Not interested",
};

const statusStyles: Record<string, string> = {
  PENDING: "bg-amber-400/15 text-amber-300",
  IN_PROGRESS: "bg-sky-400/15 text-sky-300",
  IN_REVIEW: "bg-purple-400/15 text-purple-300",
  COMPLETED: "bg-emerald-400/15 text-emerald-300",
  DROP: "bg-rose-400/15 text-rose-300",
  HIT_AND_RUN: "bg-orange-400/15 text-orange-300",
  VM: "bg-cyan-400/15 text-cyan-300",
  NOT_INTERESTED: "bg-slate-400/15 text-slate-300",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function DocumentResult({
  item,
  onOpen,
}: {
  item: DocumentSearchItem;
  onOpen: (caseId: string) => void;
}) {
  const statusLabel =
    statusLabels[item.case.status_code] ??
    item.case.status_code;

  const statusStyle =
    statusStyles[item.case.status_code] ??
    "bg-slate-400/15 text-slate-300";

  return (
    <article className="mc-fade-in rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)] p-4 transition hover:border-[var(--mc-accent)] hover:shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="rounded-lg bg-red-400/15 p-2 text-red-300">
            <FileText size={21} />
          </div>

          <div className="min-w-0">
            <h3
              className="break-words text-sm font-semibold text-[var(--mc-text)]"
              title={item.original_filename}
            >
              {item.original_filename}
            </h3>

            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--mc-muted)]">
              <span>
                Case:{" "}
                <strong className="text-[var(--mc-text)]">
                  {item.case.case_number}
                </strong>
              </span>

              <span className="text-[var(--mc-line)]">•</span>

              <span
                className={`rounded-full px-2 py-1 font-medium ${statusStyle}`}
              >
                {statusLabel}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpen(item.case.id)}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-[var(--mc-line)] px-3 py-2 text-sm font-medium text-[var(--mc-accent)] transition hover:bg-[var(--mc-active)]"
        >
          <FolderOpen size={16} />
          Open case
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 border-t border-[var(--mc-line)] pt-3 text-xs text-[var(--mc-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <MapPin size={14} />
          {item.case.location ?? "No location"}
        </span>

        <span className="inline-flex items-center gap-1.5">
          <UserRound size={14} />
          {item.case.assigned_to
            ? item.case.assigned_to.full_name
            : "Unassigned"}
        </span>

        <span className="inline-flex items-center gap-1.5">
          <CalendarDays size={14} />
          {formatDate(item.uploaded_at)}
        </span>
      </div>
    </article>
  );
}

export default function DocumentSearchPage() {
  const { user } = useAuth();

  const queryClient = useQueryClient();

  const updateStatusMutation = useUpdateCaseStatus();

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [selectedCaseId, setSelectedCaseId] =
    useState<string | null>(null);

  const pageSize = 10;

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [search]);

  const searchQuery = useQuery({
    queryKey: [
      "document-search",
      debouncedSearch,
      page,
      pageSize,
    ],
    queryFn: () =>
      documentSearchService.search(
        debouncedSearch,
        page,
        pageSize,
      ),
    enabled: debouncedSearch.length >= 2,
    staleTime: 15_000,
    retry: 1,
  });

  function clearSearch() {
    setSearch("");
    setDebouncedSearch("");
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
        onSuccess: async () => {
          // Refresh document search results after updating the case.
          await queryClient.invalidateQueries({
            queryKey: ["document-search"],
          });
        },
      },
    );
  }

  const canSearch =
    user?.role === "ADMIN" ||
    user?.role === "MANAGER";

  if (!canSearch) {
    return (
      <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-5 text-sm text-red-300">
        You are not allowed to search documents.
      </div>
    );
  }

  return (
    <section className="mc-fade-in space-y-4">
      <header>
        <h1 className="text-2xl font-bold text-[var(--mc-text)]">
          Document Search
        </h1>

        <p className="mt-1 text-sm text-[var(--mc-muted)]">
          Find a PDF and identify the case where it was uploaded.
        </p>
      </header>

      {/* Search bar */}
      <div className="rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)] p-3">
        <div className="flex items-center gap-2">
          <Search
            size={19}
            className="shrink-0 text-[var(--mc-muted)]"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Enter document name, number or part of the filename..."
            className="min-w-0 flex-1 border-0 bg-transparent py-2 text-sm text-[var(--mc-text)] outline-none placeholder:text-[var(--mc-muted)] focus:ring-0"
          />

          {search && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              className="rounded-md p-2 text-[var(--mc-muted)] hover:bg-[var(--mc-panel-2)] hover:text-[var(--mc-text)]"
            >
              <X size={17} />
            </button>
          )}
        </div>

        <p className="mt-1 pl-7 text-xs text-[var(--mc-muted)]">
          Search by full or partial filename. Enter at least 2 characters.
        </p>
      </div>

      {/* Initial state */}
      {debouncedSearch.length < 2 && (
        <div className="rounded-xl border border-dashed border-[var(--mc-line)] bg-[var(--mc-panel)] px-5 py-10 text-center">
          <Search
            size={28}
            className="mx-auto text-[var(--mc-line)]"
          />

          <p className="mt-3 text-sm font-medium text-[var(--mc-text)]">
            Search for a document
          </p>

          <p className="mt-1 text-xs text-[var(--mc-muted)]">
            For example: 1914, 711242464 or 2026-0092724.
          </p>
        </div>
      )}

      {debouncedSearch.length >= 2 && searchQuery.isLoading && (
        <div className="space-y-3" role="status" aria-label="Searching documents">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)] p-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mc-skeleton h-10 w-10 rounded-lg" />

                  <div className="min-w-0 flex-1">
                    <div className="mc-skeleton h-4 w-2/3 rounded-full" />

                    <div className="mt-2 flex items-center gap-2">
                      <div className="mc-skeleton h-3 w-40 rounded-full" />

                      <div className="mc-skeleton h-6 w-24 rounded-full" />
                    </div>
                  </div>
                </div>

                <div className="mc-skeleton h-9 w-28 rounded-lg" />
              </div>

              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 border-t border-[var(--mc-line)] pt-3">
                <div className="mc-skeleton h-3 w-32 rounded-full" />

                <div className="mc-skeleton h-3 w-36 rounded-full" />

                <div className="mc-skeleton h-3 w-28 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {searchQuery.isError && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300"
        >
          The documents could not be searched. Please try again.
        </div>
      )}

      {/* Results */}
      {searchQuery.data && (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-[var(--mc-muted)]">
              <strong className="text-[var(--mc-text)]">
                {searchQuery.data.total}
              </strong>{" "}
              {searchQuery.data.total === 1
                ? "document found"
                : "documents found"}
            </p>

            {searchQuery.isFetching && (
              <LoaderCircle
                size={16}
                className="animate-spin text-[var(--mc-muted)]"
              />
            )}
          </div>

          {searchQuery.data.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--mc-line)] bg-[var(--mc-panel)] p-8 text-center">
              <FileText
                size={27}
                className="mx-auto text-[var(--mc-line)]"
              />

              <p className="mt-3 text-sm font-medium text-[var(--mc-text)]">
                No documents found
              </p>

              <p className="mt-1 text-xs text-[var(--mc-muted)]">
                Try another document number or filename.
              </p>
            </div>
          ) : (
            <div className="mc-fade-in space-y-3">
              {searchQuery.data.items.map((item) => (
                <DocumentResult
                  key={item.id}
                  item={item}
                  onOpen={setSelectedCaseId}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {searchQuery.data.pages > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)] px-4 py-3">
              <p className="text-xs text-[var(--mc-muted)]">
                Page {searchQuery.data.page} of{" "}
                {searchQuery.data.pages}
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={
                    page <= 1 || searchQuery.isFetching
                  }
                  onClick={() =>
                    setPage((current) => current - 1)
                  }
                  className="rounded-lg border border-[var(--mc-line)] px-3 py-2 text-xs font-medium text-[var(--mc-text)] hover:bg-[var(--mc-panel-2)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={
                    page >= searchQuery.data.pages ||
                    searchQuery.isFetching
                  }
                  onClick={() =>
                    setPage((current) => current + 1)
                  }
                  className="rounded-lg border border-[var(--mc-line)] px-3 py-2 text-xs font-medium text-[var(--mc-text)] hover:bg-[var(--mc-panel-2)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Document viewer */}
      {selectedCaseId && user && searchQuery.data && (
        (() => {
          const selectedDocument = searchQuery.data.items.find(
            (item) => item.case.id === selectedCaseId,
          );

          if (!selectedDocument) {
            return null;
          }

          return (
            <DocumentViewer
              key={selectedCaseId}
              caseId={selectedCaseId}
              caseNumber={selectedDocument.case.case_number}
              currentStatus={
                selectedDocument.case.status_code as CaseStatus
              }
              onStatusChange={handleStatusChange}
              isUpdatingStatus={
                updateStatusMutation.isPending &&
                updateStatusMutation.variables?.caseId ===
                  selectedCaseId
              }
              currentUserId={user.id}
              currentUserRole={user.role}
              onClose={() => setSelectedCaseId(null)}
            />
          );
        })()
      )}
    </section>
  );
}
