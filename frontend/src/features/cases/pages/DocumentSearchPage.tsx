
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
  PENDING: "bg-amber-100 text-amber-800",
  IN_PROGRESS: "bg-blue-100 text-blue-800",
  IN_REVIEW: "bg-purple-100 text-purple-800",
  COMPLETED: "bg-emerald-100 text-emerald-800",
  DROP: "bg-rose-100 text-rose-800",
  HIT_AND_RUN: "bg-orange-100 text-orange-800",
  VM: "bg-cyan-100 text-cyan-800",
  NOT_INTERESTED: "bg-slate-200 text-slate-700",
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
    "bg-slate-100 text-slate-700";

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-300 hover:shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="rounded-lg bg-red-50 p-2 text-red-600">
            <FileText size={21} />
          </div>

          <div className="min-w-0">
            <h3
              className="break-words text-sm font-semibold text-slate-900"
              title={item.original_filename}
            >
              {item.original_filename}
            </h3>

            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>
                Case:{" "}
                <strong className="text-slate-700">
                  {item.case.case_number}
                </strong>
              </span>

              <span className="text-slate-300">•</span>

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
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-50"
        >
          <FolderOpen size={16} />
          Open case
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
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
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
        You are not allowed to search documents.
      </div>
    );
  }

  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">
          Document Search
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Find a PDF and identify the case where it was uploaded.
        </p>
      </header>

      {/* Search bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-2">
          <Search
            size={19}
            className="shrink-0 text-slate-400"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Enter document name, number or part of the filename..."
            className="min-w-0 flex-1 border-0 bg-transparent py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:ring-0"
          />

          {search && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={17} />
            </button>
          )}
        </div>

        <p className="mt-1 pl-7 text-xs text-slate-400">
          Search by full or partial filename. Enter at least 2 characters.
        </p>
      </div>

      {/* Initial state */}
      {debouncedSearch.length < 2 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
          <Search
            size={28}
            className="mx-auto text-slate-300"
          />

          <p className="mt-3 text-sm font-medium text-slate-700">
            Search for a document
          </p>

          <p className="mt-1 text-xs text-slate-500">
            For example: 1914, 711242464 or 2026-0092724.
          </p>
        </div>
      )}

      {/* Loading */}
      {debouncedSearch.length >= 2 && searchQuery.isLoading && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          <LoaderCircle size={18} className="animate-spin" />
          Searching documents...
        </div>
      )}

      {/* Error */}
      {searchQuery.isError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          The documents could not be searched. Please try again.
        </div>
      )}

      {/* Results */}
      {searchQuery.data && (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              <strong className="text-slate-900">
                {searchQuery.data.total}
              </strong>{" "}
              {searchQuery.data.total === 1
                ? "document found"
                : "documents found"}
            </p>

            {searchQuery.isFetching && (
              <LoaderCircle
                size={16}
                className="animate-spin text-slate-400"
              />
            )}
          </div>

          {searchQuery.data.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <FileText
                size={27}
                className="mx-auto text-slate-300"
              />

              <p className="mt-3 text-sm font-medium text-slate-700">
                No documents found
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Try another document number or filename.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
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
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
              <p className="text-xs text-slate-500">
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
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40"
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
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40"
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
