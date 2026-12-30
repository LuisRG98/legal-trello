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

import "./document-search-workspace.css";

const statusLabels: Record<string, string> = {
  SIGNED: "Signed",
  DROPPED: "Dropped",
  NOT_INTERESTED: "Not Interested",
  OK_TO_CALL: "Ok to Call",
  WRONG_NUMBERS: "Wrong Numbers",
  PARKED_CAR_1_VEHICLE: "Parked Car/ 1 Vehicle",
  BRAND_NEW_CAR: "Brand New Car",
  HIT_AND_RUN: "Hit & Run",
  TOO_OLD: "Too Old",
  NO_INSURANCE: "No Insurance",
};

const statusStyles: Record<string, string> = {
  SIGNED: "bg-[var(--mc-accent)]/15 text-[var(--mc-accent)]",
  DROPPED: "bg-rose-400/15 text-rose-300",
  NOT_INTERESTED: "bg-slate-400/15 text-slate-300",
  OK_TO_CALL: "bg-sky-400/15 text-sky-300",
  WRONG_NUMBERS: "bg-orange-400/15 text-orange-300",
  PARKED_CAR_1_VEHICLE: "bg-blue-400/15 text-blue-300",
  BRAND_NEW_CAR: "bg-indigo-400/15 text-indigo-300",
  HIT_AND_RUN: "bg-cyan-400/15 text-cyan-300",
  TOO_OLD: "bg-slate-400/15 text-slate-300",
  NO_INSURANCE: "bg-violet-400/15 text-violet-300",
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
    <li className="doc-row">
      <div className="doc-doc-cell">
        <div className="doc-file-icon">
          <FileText size={20} aria-hidden="true" />
        </div>

        <div className="min-w-0">
          <span className="doc-cell-label">Document</span>

          <h3
            className="doc-filename"
            title={item.original_filename}
          >
            {item.original_filename}
          </h3>

          <p className="doc-uploaded">
            <CalendarDays size={14} aria-hidden="true" />
            {formatDate(item.uploaded_at)}
          </p>
        </div>
      </div>

      <div className="doc-case-cell">
        <span className="doc-cell-label">Case</span>

        <p className="doc-case-number">
          {item.case.case_number}
        </p>

        <span
          className={`doc-status ${statusStyle}`}
        >
          {statusLabel}
        </span>

        <p className="doc-case-meta">
          <span>
            <MapPin size={14} aria-hidden="true" />
            {item.case.location ?? "No location"}
          </span>

          <span>
            <UserRound size={14} aria-hidden="true" />
            {item.case.assigned_to
              ? item.case.assigned_to.full_name
              : "Unassigned"}
          </span>
        </p>
      </div>

      <button
        type="button"
        onClick={() => onOpen(item.case.id)}
        className="doc-open"
      >
        <FolderOpen size={16} aria-hidden="true" />
        Open case
      </button>
    </li>
  );
}

function DocumentResultSkeleton() {
  return (
    <li className="doc-row doc-row--skeleton">
      <div className="doc-doc-cell">
        <div className="mc-skeleton doc-skel-file rounded-lg" />

        <div className="min-w-0 flex-1">
          <div className="mc-skeleton doc-skel-line w-2/3 rounded-full" />

          <div className="mc-skeleton doc-skel-line mt-2 w-40 rounded-full" />
        </div>
      </div>

      <div className="doc-case-cell">
        <div className="mc-skeleton doc-skel-line w-36 rounded-full" />

        <div className="mc-skeleton doc-skel-pill mt-2 rounded-full" />
      </div>

      <div className="mc-skeleton doc-skel-open rounded-lg" />
    </li>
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
    <section className="mc-fade-in doc">
      <header className="doc-heading">
        <h1 className="doc-title">
          Document Search
        </h1>

        <p className="doc-subtitle">
          Find a PDF and identify the case where it was uploaded.
        </p>
      </header>

      {/* Search console */}
      <div
        className="doc-console"
        role="search"
      >
        <div className="doc-console-field">
          <Search
            size={20}
            aria-hidden="true"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Enter document name, number or part of the filename..."
            aria-label="Search documents"
            className="doc-input"
          />

          {search && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              className="doc-clear"
            >
              <X size={17} aria-hidden="true" />
            </button>
          )}
        </div>

        <p className="doc-console-hint">
          Search by full or partial filename. Enter at least 2 characters.
        </p>
      </div>

      {/* Initial state */}
      {debouncedSearch.length < 2 && (
        <div className="doc-state">
          <Search
            size={28}
            aria-hidden="true"
            className="mx-auto text-[var(--mc-line)]"
          />

          <p className="doc-state-title">
            Search for a document
          </p>

          <p className="doc-state-text">
            For example:
          </p>

          <div className="doc-state-examples">
            <span>1914</span>
            <span>711242464</span>
            <span>2026-0092724</span>
          </div>
        </div>
      )}

      {debouncedSearch.length >= 2 && searchQuery.isLoading && (
        <div
          role="status"
          aria-label="Searching documents"
        >
          <div className="doc-ledger-head" aria-hidden="true">
            <span className="doc-cell-label">Document</span>
            <span className="doc-cell-label">Case</span>
            <span className="doc-cell-label">Actions</span>
          </div>

          <ul className="doc-ledger">
            {[0, 1, 2].map((index) => (
              <DocumentResultSkeleton key={index} />
            ))}
          </ul>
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
          <div className="doc-summary">
            <p className="doc-summary-count">
              <strong>
                {searchQuery.data.total}
              </strong>{" "}
              {searchQuery.data.total === 1
                ? "document found"
                : "documents found"}
              {searchQuery.data.pages > 1 && (
                <> · page {searchQuery.data.page} of {searchQuery.data.pages}</>
              )}
            </p>

            {searchQuery.isFetching && (
              <LoaderCircle
                size={16}
                aria-hidden="true"
                className="animate-spin text-[var(--mc-muted)]"
              />
            )}
          </div>

          {searchQuery.data.items.length === 0 ? (
            <div className="doc-state">
              <FileText
                size={27}
                aria-hidden="true"
                className="mx-auto text-[var(--mc-line)]"
              />

              <p className="doc-state-title">
                No documents found
              </p>

              <p className="doc-state-text">
                Try another document number or filename.
              </p>
            </div>
          ) : (
            <div className="mc-fade-in">
              <div className="doc-ledger-head" aria-hidden="true">
                <span className="doc-cell-label">Document</span>
                <span className="doc-cell-label">Case</span>
                <span className="doc-cell-label">Actions</span>
              </div>

              <ul className="doc-ledger">
                {searchQuery.data.items.map((item) => (
                  <DocumentResult
                    key={item.id}
                    item={item}
                    onOpen={setSelectedCaseId}
                  />
                ))}
              </ul>
            </div>
          )}

          {/* Pagination */}
          {searchQuery.data.pages > 1 && (
            <div className="doc-pagination">
              <p className="doc-pagination-info">
                Page {searchQuery.data.page} of{" "}
                {searchQuery.data.pages}
              </p>

              <div className="doc-pagination-actions">
                <button
                  type="button"
                  disabled={
                    page <= 1 || searchQuery.isFetching
                  }
                  onClick={() =>
                    setPage((current) => current - 1)
                  }
                  className="doc-page-button"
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
                  className="doc-page-button"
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
