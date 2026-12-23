
import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";

import {
  ChevronLeft,
  ChevronRight,
  Download,
  Minus,
  Plus,
  MessageSquare,
  ClipboardList,
  Activity,
  FileText,
} from "lucide-react";

import { useCaseDocuments } from "../hooks/useCases";
import { caseService } from "../services/caseService";

import type { CaseStatus } from "../types/case.types";

import CommentSection from "./CommentSection";
import ActivityTimeline from "./ActivityTimeline";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

type UserRole = "SALES" | "MANAGER" | "ADMIN";
type SidebarPanel = "comments" | "intake" | "activity";

interface DocumentViewerProps {
  caseId: string;
  caseNumber: string;
  currentStatus: CaseStatus;
  onStatusChange: (caseId: string, status: CaseStatus) => void;
  isUpdatingStatus: boolean;
  currentUserId: string;
  currentUserRole: UserRole;
  onClose: () => void;
}

const STATUS_OPTIONS: {
  value: CaseStatus;
  label: string;
}[] = [
  { value: "PENDING", label: "Pending" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "IN_REVIEW", label: "In Review" },
  { value: "COMPLETED", label: "Completed" },
  { value: "DROP", label: "Drop" },
  { value: "HIT_AND_RUN", label: "Hit & Run" },
  { value: "VM", label: "VM" },
  { value: "NOT_INTERESTED", label: "Not interested" },
];

export default function DocumentViewer({
  caseId,
  caseNumber,
  currentStatus,
  onStatusChange,
  isUpdatingStatus,
  currentUserId,
  currentUserRole,
  onClose,
}: DocumentViewerProps) {
  const [activePanel, setActivePanel] =
    useState<SidebarPanel>("comments");

  const [selectedDocumentId, setSelectedDocumentId] =
    useState<string | null>(null);

  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1);

  const viewerRef = useRef<HTMLDivElement | null>(null);
  const [viewerWidth, setViewerWidth] = useState(800);

  const canDownload =
    currentUserRole === "MANAGER" ||
    currentUserRole === "ADMIN";

  const canManageIntake =
    currentUserRole === "MANAGER" ||
    currentUserRole === "ADMIN";

  const {
    data: documents,
    isLoading,
    isError,
  } = useCaseDocuments(caseId);

  const selectedDocument = documents?.find(
    (document) => document.id === selectedDocumentId,
  );

  // Measure PDF viewer width.
  useEffect(() => {
    const element = viewerRef.current;

    if (!element) return;

    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;

      if (width) {
        setViewerWidth(Math.max(280, width - 40));
      }
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  // Load PDF only when the selected document changes.
  useEffect(() => {
    if (!selectedDocumentId) {
      setPdfUrl(null);
      setNumPages(0);
      setPageNumber(1);
      return;
    }

    let objectUrl: string | null = null;
    let cancelled = false;

    const loadDocument = async () => {
      try {
        setPdfLoading(true);
        setPdfError(null);
        setPdfUrl(null);
        setNumPages(0);
        setPageNumber(1);

        const blob = await caseService.viewDocument(
          selectedDocumentId,
        );

        if (cancelled) return;

        objectUrl = URL.createObjectURL(blob);
        setPdfUrl(objectUrl);
      } catch {
        if (!cancelled) {
          setPdfError("Unable to load this document.");
        }
      } finally {
        if (!cancelled) {
          setPdfLoading(false);
        }
      }
    };

    loadDocument();

    return () => {
      cancelled = true;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [selectedDocumentId]);

  const handleDocumentLoad = ({
    numPages: totalPages,
  }: {
    numPages: number;
  }) => {
    setNumPages(totalPages);
    setPageNumber(1);
  };

  const handlePreviousPage = () => {
    setPageNumber((current) => Math.max(1, current - 1));
  };

  const handleNextPage = () => {
    setPageNumber((current) =>
      Math.min(numPages, current + 1),
    );
  };

  const handleZoomIn = () => {
    setScale((current) => Math.min(2, current + 0.1));
  };

  const handleZoomOut = () => {
    setScale((current) => Math.max(0.5, current - 0.1));
  };

  const handlePanelChange = (panel: SidebarPanel) => {
    if (panel === "intake" && !canManageIntake) {
      return;
    }

    setActivePanel(panel);
  };

  const handleStatusChange = (newStatus: CaseStatus) => {
    if (
      newStatus === currentStatus ||
      isUpdatingStatus
    ) {
      return;
    }

    onStatusChange(caseId, newStatus);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="
          flex h-[calc(100dvh-1rem)]
          max-h-[calc(100dvh-1rem)]
          min-h-0 w-full max-w-7xl
          flex-col overflow-hidden
          rounded-xl bg-white shadow-2xl
          sm:h-[92dvh] sm:max-h-[92dvh]
        "
        onClick={(event) => event.stopPropagation()}
      >
        {/* HEADER: CASE NUMBER */}
        <header className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold text-slate-900">
              {caseNumber}
            </h2>

            <p className="text-xs text-slate-500">
              Case documents
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="ml-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close viewer"
          >
            &times;
          </button>
        </header>

        {/* MAIN LAYOUT */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
          {/* LEFT SIDEBAR */}
          <aside
            className="
              flex h-[48%] max-h-[48%] min-h-0 shrink-0 flex-col
              border-b border-slate-200 bg-slate-50
              md:h-auto md:max-h-none md:w-[390px]
              md:border-b-0 md:border-r
              lg:w-[420px]
            "
          >
            {/* DOCUMENTS */}
            <section
              className="
                flex h-auto max-h-[90px] min-h-0
                shrink-0 flex-col overflow-hidden
                border-b border-slate-200
                md:max-h-[100px]
              "
            >
              <div className="flex shrink-0 items-center justify-between px-3 py-1">
                <h3 className="text-xs font-semibold text-slate-700">
                  Available documents
                </h3>

                <span className="text-xs text-slate-400">
                  {documents?.length ?? 0}
                </span>
              </div>

              <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-1">
                {isLoading && (
                  <p className="px-1 text-xs text-slate-500">
                    Loading documents...
                  </p>
                )}

                {isError && (
                  <p className="px-1 text-xs text-red-600">
                    Could not load documents.
                  </p>
                )}

                {!isLoading &&
                  !isError &&
                  documents?.length === 0 && (
                    <p className="px-1 text-xs text-slate-500">
                      No documents available.
                    </p>
                  )}

                {documents?.map((document) => (
                  <button
                    key={document.id}
                    type="button"
                    onClick={() =>
                      setSelectedDocumentId(document.id)
                    }
                    className={`
                      flex w-full items-center gap-2
                      rounded-md border px-2 py-1
                      text-left transition
                      ${
                        selectedDocumentId === document.id
                          ? "border-blue-500 bg-blue-50"
                          : "border-slate-200 bg-white hover:bg-slate-100"
                      }
                    `}
                  >
                    <FileText
                      size={14}
                      className="shrink-0 text-slate-500"
                    />

                    <span className="min-w-0 flex-1 truncate text-xs font-medium text-slate-700">
                      {document.original_filename}
                    </span>

                    <span className="shrink-0 text-[10px] text-slate-400">
                      {(document.file_size / 1024).toFixed(0)} KB
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* SIDEBAR TABS AND CONTENT */}
            <section className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
              {/* TABS */}
              <div className="flex shrink-0 border-b border-slate-200 bg-white">
                <button
                  type="button"
                  onClick={() => handlePanelChange("comments")}
                  aria-selected={activePanel === "comments"}
                  className={`
                    flex flex-1 items-center justify-center gap-1.5
                    border-b-2 px-2 py-2.5 text-xs font-medium transition
                    ${
                      activePanel === "comments"
                        ? "border-blue-600 text-blue-600"
                        : "border-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                    }
                  `}
                >
                  <MessageSquare size={14} />
                  Comments
                </button>

                {canManageIntake && (
                  <button
                    type="button"
                    onClick={() => handlePanelChange("intake")}
                    aria-selected={activePanel === "intake"}
                    className={`
                      flex flex-1 items-center justify-center gap-1.5
                      border-b-2 px-2 py-2.5 text-xs font-medium transition
                      ${
                        activePanel === "intake"
                          ? "border-blue-600 text-blue-600"
                          : "border-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                      }
                    `}
                  >
                    <ClipboardList size={14} />
                    Intake
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handlePanelChange("activity")}
                  aria-selected={activePanel === "activity"}
                  className={`
                    flex flex-1 items-center justify-center gap-1.5
                    border-b-2 px-2 py-2.5 text-xs font-medium transition
                    ${
                      activePanel === "activity"
                        ? "border-blue-600 text-blue-600"
                        : "border-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                    }
                  `}
                >
                  <Activity size={14} />
                  Activity
                </button>
              </div>

              {/* PANEL CONTENT */}
              <div className="min-h-0 flex-1 overflow-hidden">
                {activePanel === "comments" && (
                  <CommentSection
                    caseId={caseId}
                    currentUserId={currentUserId}
                    currentUserRole={currentUserRole}
                  />
                )}

                {activePanel === "intake" && canManageIntake && (
                  <div className="flex h-full min-h-0 flex-col bg-slate-50">
                    <div className="shrink-0 border-b border-slate-200 bg-white px-3 py-2">
                      <h3 className="text-sm font-semibold text-slate-800">
                        Client Intake
                      </h3>

                      <p className="mt-0.5 text-xs text-slate-500">
                        Client and accident information.
                      </p>
                    </div>

                    <div className="min-h-0 flex-1 overflow-y-auto p-3">
                      <div className="rounded-lg border border-dashed border-blue-300 bg-blue-50 p-3">
                        <p className="text-sm font-semibold text-blue-900">
                          Intake form
                        </p>

                        <p className="mt-1 text-xs leading-5 text-blue-800">
                          The form will be connected to the database
                          in the next implementation step.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {activePanel === "activity" && (
                  <div className="h-full min-h-0 overflow-hidden">
                    <ActivityTimeline caseId={caseId} />
                  </div>
                )}
              </div>
            </section>
          </aside>

          {/* PDF VIEWER */}
          <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-slate-100">
            {/* PDF TOOLBAR */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2">
              {/* Document name and case status */}
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <div className="flex min-w-0 max-w-full items-center gap-1.5">
                  <FileText
                    size={15}
                    className="shrink-0 text-slate-500"
                  />

                  <span
                    className="max-w-[180px] truncate text-xs font-medium text-slate-700 sm:max-w-[260px]"
                    title={selectedDocument?.original_filename ?? ""}
                  >
                    {selectedDocument?.original_filename ??
                      "No document selected"}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <label
                    htmlFor="document-viewer-status"
                    className="whitespace-nowrap text-[11px] font-medium text-slate-500"
                  >
                    Status
                  </label>

                  <select
                    id="document-viewer-status"
                    value={currentStatus}
                    disabled={isUpdatingStatus}
                    onChange={(event) =>
                      handleStatusChange(
                        event.target.value as CaseStatus,
                      )
                    }
                    className="max-w-[155px] rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-wait disabled:opacity-60"
                  >
                    {STATUS_OPTIONS.map((option) => (
                      <option
                        key={option.value}
                        value={option.value}
                      >
                        {option.label}
                      </option>
                    ))}
                  </select>

                  {isUpdatingStatus && (
                    <span className="whitespace-nowrap text-[10px] text-blue-600">
                      Saving...
                    </span>
                  )}
                </div>
              </div>

              {/* PDF navigation */}
              <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                <button
                  type="button"
                  onClick={handlePreviousPage}
                  disabled={!pdfUrl || pageNumber <= 1}
                  className="rounded-md p-2 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={18} />
                </button>

                <span className="min-w-16 text-center text-xs text-slate-600 sm:min-w-24">
                  {pdfUrl
                    ? `${pageNumber} / ${numPages || "..."}`
                    : "— / —"}
                </span>

                <button
                  type="button"
                  onClick={handleNextPage}
                  disabled={!pdfUrl || pageNumber >= numPages}
                  className="rounded-md p-2 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              {/* Zoom and download */}
              <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  disabled={!pdfUrl || scale <= 0.5}
                  className="rounded-md p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                  aria-label="Zoom out"
                >
                  <Minus size={17} />
                </button>

                <span className="min-w-10 text-center text-xs text-slate-600 sm:min-w-12">
                  {Math.round(scale * 100)}%
                </span>

                <button
                  type="button"
                  onClick={handleZoomIn}
                  disabled={!pdfUrl || scale >= 2}
                  className="rounded-md p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                  aria-label="Zoom in"
                >
                  <Plus size={17} />
                </button>

                {canDownload && pdfUrl && (
                  <a
                    href={pdfUrl}
                    download={
                      selectedDocument?.original_filename ??
                      "document.pdf"
                    }
                    className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-blue-700 sm:ml-2 sm:gap-2 sm:text-sm"
                  >
                    <Download size={15} />
                    <span className="hidden sm:inline">
                      Download
                    </span>
                  </a>
                )}
              </div>
            </div>

            {/* PDF CANVAS */}
            <div
              ref={viewerRef}
              className="min-h-0 flex-1 overflow-auto p-3 sm:p-4"
            >
              {!selectedDocumentId && (
                <div className="flex h-full items-center justify-center p-6 text-center">
                  <div>
                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm">
                      <FileText size={28} />
                    </div>

                    <p className="font-medium text-slate-600">
                      Select a document
                    </p>

                    <p className="mt-1 text-sm text-slate-400">
                      Choose a PDF from the document list to preview it.
                    </p>
                  </div>
                </div>
              )}

              {pdfLoading && (
                <div className="flex h-full items-center justify-center">
                  <p className="text-sm text-slate-500">
                    Loading PDF...
                  </p>
                </div>
              )}

              {pdfError && (
                <div className="flex h-full items-center justify-center p-6">
                  <p className="text-sm text-red-600">
                    {pdfError}
                  </p>
                </div>
              )}

              {pdfUrl && !pdfLoading && !pdfError && (
                <div className="flex justify-center">
                  <Document
                    file={pdfUrl}
                    onLoadSuccess={handleDocumentLoad}
                    onLoadError={() =>
                      setPdfError("Unable to render this PDF.")
                    }
                    loading={
                      <p className="text-sm text-slate-500">
                        Rendering PDF...
                      </p>
                    }
                    error={
                      <p className="text-sm text-red-600">
                        Could not render this PDF.
                      </p>
                    }
                  >
                    <Page
                      pageNumber={pageNumber}
                      width={Math.min(viewerWidth, 1000)}
                      scale={scale}
                      renderTextLayer={false}
                      renderAnnotationLayer={false}
                      className="overflow-hidden rounded shadow-lg"
                    />
                  </Document>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
