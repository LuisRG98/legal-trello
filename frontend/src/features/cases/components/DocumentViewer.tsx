import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/TextLayer.css";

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
  X,
} from "lucide-react";

import { useCaseDocuments } from "../hooks/useCases";
import { caseService } from "../services/caseService";

import type { CaseStatus } from "../types/case.types";

import CommentSection from "./CommentSection";
import ActivityTimeline from "./ActivityTimeline";
import IntakeForm from "./IntakeForm";

import "./document-review-drawer.css";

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
  /**
   * Render comments, intake and activity inside the PDF viewer sidebar.
   * The integrated modal layout is enabled for the case workspace.
   */
  casePanels?: boolean;
  initialDocumentId?: string;
}

const STATUS_OPTIONS: {
  value: CaseStatus;
  label: string;
}[] = [
  { value: "SIGNED", label: "Signed" },
  { value: "DROPPED", label: "Dropped" },
  { value: "NOT_INTERESTED", label: "Not Interested" },
  { value: "OK_TO_CALL", label: "Ok to Call" },
  { value: "WRONG_NUMBERS", label: "Wrong Numbers" },
  { value: "PARKED_CAR_1_VEHICLE", label: "Parked Car/ 1 Vehicle" },
  { value: "BRAND_NEW_CAR", label: "Brand New Car" },
  { value: "HIT_AND_RUN", label: "Hit & Run" },
  { value: "TOO_OLD", label: "Too Old" },
  { value: "NO_INSURANCE", label: "No Insurance" },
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
  casePanels = true,
  initialDocumentId,
}: DocumentViewerProps) {
  const [activePanel, setActivePanel] =
    useState<SidebarPanel>("comments");

  const [selectedDocumentId, setSelectedDocumentId] =
    useState<string | null>(initialDocumentId ?? null);

  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(Boolean(initialDocumentId));
  const [pdfError, setPdfError] = useState<string | null>(null);

  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1);

  const viewerRef = useRef<HTMLDivElement | null>(null);
  const [viewerWidth, setViewerWidth] = useState(800);

  const dialogRef = useRef<HTMLDivElement | null>(null);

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

  // Dialog chrome: the rest of the app is inert while the viewer is open,
  // focus moves into the dialog and returns to the opener on close.
  useEffect(() => {
    const appRoot = document.getElementById("root");
    const previouslyInert = appRoot?.hasAttribute("inert") ?? false;
    const restoreFocusTo =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    if (appRoot && !previouslyInert) {
      appRoot.setAttribute("inert", "");
    }

    dialogRef.current?.focus();

    return () => {
      if (appRoot && !previouslyInert) {
        appRoot.removeAttribute("inert");
      }

      restoreFocusTo?.focus();
    };
  }, []);

  // Escape closes the viewer.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;

      event.stopPropagation();
      onClose();
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  // Selecting a document resets the PDF state here; the effect below only
  // fetches the blob, so no state is set synchronously inside it.
  const handleDocumentSelect = (documentId: string) => {
    if (documentId === selectedDocumentId) return;

    setSelectedDocumentId(documentId);
    setPdfUrl(null);
    setNumPages(0);
    setPageNumber(1);
    setPdfError(null);
    setPdfLoading(true);
  };

  // Load the selected PDF and revoke its object URL when it changes or on unmount.
  useEffect(() => {
    if (!selectedDocumentId) return;

    let objectUrl: string | null = null;
    let cancelled = false;

    caseService
      .viewDocument(selectedDocumentId)
      .then((blob) => {
        if (cancelled) return;

        objectUrl = URL.createObjectURL(blob);
        setPdfUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) {
          setPdfError("Unable to load this document.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setPdfLoading(false);
        }
      });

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

  /* Shared pieces used by both the modal viewer and the review drawer. */

  const statusControl = (
    <div className="flex items-center gap-1.5">
      <label
        htmlFor="document-viewer-status"
        className="whitespace-nowrap text-[11px] font-medium text-[var(--mc-muted)]"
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
        className="max-w-[155px] rounded-md border border-[var(--mc-line)] bg-[var(--mc-panel)] px-2 py-1.5 text-xs font-semibold text-[var(--mc-muted)] outline-none transition focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/30 disabled:cursor-wait disabled:opacity-60"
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
        <span className="whitespace-nowrap text-[10px] text-[var(--mc-accent)]">
          Saving...
        </span>
      )}
    </div>
  );

  const pagerControls = (
    <>
      <button
        type="button"
        onClick={handlePreviousPage}
        disabled={!pdfUrl || pageNumber <= 1}
        className="rounded-md p-2 text-[var(--mc-muted)] hover:bg-[var(--mc-panel-2)] disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Previous page"
      >
        <ChevronLeft size={18} />
      </button>

      <span className="min-w-16 text-center text-xs text-[var(--mc-muted)] sm:min-w-24">
        {pdfUrl
          ? `${pageNumber} / ${numPages || "..."}`
          : "— / —"}
      </span>

      <button
        type="button"
        onClick={handleNextPage}
        disabled={!pdfUrl || pageNumber >= numPages}
        className="rounded-md p-2 text-[var(--mc-muted)] hover:bg-[var(--mc-panel-2)] disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Next page"
      >
        <ChevronRight size={18} />
      </button>
    </>
  );

  const zoomControls = (
    <>
      <button
        type="button"
        onClick={handleZoomOut}
        disabled={!pdfUrl || scale <= 0.5}
        className="rounded-md p-2 text-[var(--mc-muted)] hover:bg-[var(--mc-panel-2)] disabled:opacity-40"
        aria-label="Zoom out"
      >
        <Minus size={17} />
      </button>

      <span className="min-w-10 text-center text-xs text-[var(--mc-muted)] sm:min-w-12">
        {Math.round(scale * 100)}%
      </span>

      <button
        type="button"
        onClick={handleZoomIn}
        disabled={!pdfUrl || scale >= 2}
        className="rounded-md p-2 text-[var(--mc-muted)] hover:bg-[var(--mc-panel-2)] disabled:opacity-40"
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
          className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-[var(--mc-action)] px-3 py-2 text-xs font-medium text-[var(--mc-action-ink)] transition hover:brightness-105 sm:ml-2 sm:gap-2 sm:text-sm"
        >
          <Download size={15} />
          <span className="hidden sm:inline">
            Download
          </span>
        </a>
      )}
    </>
  );

  const documentBody = (
    <>
      {!selectedDocumentId && (
        <div className="flex h-full items-center justify-center p-6 text-center">
          <div>
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--mc-panel)] text-[var(--mc-muted)] shadow-sm">
              <FileText size={28} />
            </div>

            <p className="font-medium text-[var(--mc-muted)]">
              Select a document
            </p>

            <p className="mt-1 text-sm text-[var(--mc-muted)]">
              Choose a PDF from the document list to preview it.
            </p>
          </div>
        </div>
      )}

      {pdfLoading && (
        <div className="flex h-full items-center justify-center">
          <div className="mc-skeleton h-3/4 w-full max-w-3xl rounded-xl" />
        </div>
      )}

      {pdfError && (
        <div className="flex h-full items-center justify-center p-6">
          <p className="text-sm text-[var(--mc-action)]">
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
              <div className="mc-skeleton mx-auto h-[70vh] w-full max-w-2xl rounded-xl" />
            }
            error={
              <p className="text-sm text-[var(--mc-action)]">
                Could not render this PDF.
              </p>
            }
          >
            <Page
              pageNumber={pageNumber}
              width={Math.min(viewerWidth, 1000)}
              scale={scale}
              renderTextLayer={true}
              renderAnnotationLayer={false}
              className="overflow-hidden rounded shadow-lg"
            />
          </Document>
        </div>
      )}
    </>
  );

  if (!casePanels) {
    // Case workspace mode: bottom review drawer. The comments, intake and
    // activity panels live in the case workspace, outside this drawer.
    return createPortal(
      <div
        className="doc-review-overlay"
        onClick={onClose}
      >
        <div className="doc-review-scrim" aria-hidden="true" />

        <section
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="document-viewer-title"
          tabIndex={-1}
          className="doc-review-sheet"
          onClick={(event) => event.stopPropagation()}
        >
          {/* HEADER */}
          <header className="doc-review-head">
            <div className="min-w-0">
              <p className="doc-review-kicker">
                Document review
              </p>

              <h2
                id="document-viewer-title"
                className="doc-review-title truncate"
              >
                {caseNumber}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="doc-review-close"
              aria-label="Close document review"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </header>

          {/* DOCUMENT SELECTOR TAB STRIP */}
          <div
            role="group"
            aria-label="Attached documents"
            className="doc-review-tabs"
          >
            {isLoading && (
              <div className="mc-skeleton doc-review-tab-skeleton" />
            )}

            {isError && (
              <p className="doc-review-tab-note">
                Could not load documents.
              </p>
            )}

            {!isLoading &&
              !isError &&
              documents?.length === 0 && (
                <p className="doc-review-tab-note">
                  No documents available.
                </p>
              )}

            {documents?.map((document, index) => (
              <button
                key={document.id}
                type="button"
                onClick={() =>
                  handleDocumentSelect(document.id)
                }
                aria-pressed={
                  selectedDocumentId === document.id
                }
                title={document.original_filename}
                className="doc-review-tab"
              >
                <span className="doc-review-tab-index">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <span className="truncate">
                  {document.original_filename}
                </span>
              </button>
            ))}
          </div>

          {/* PDF CANVAS */}
          <div
            ref={viewerRef}
            className="doc-review-body"
          >
            {documentBody}
          </div>

          {/* BOUNDED STICKY FOOTER */}
          <footer className="doc-review-foot">
            <div className="flex min-w-0 items-center gap-1.5">
              <FileText
                size={15}
                className="shrink-0 text-[var(--mc-muted)]"
              />

              <span
                className="max-w-[180px] truncate text-xs font-medium text-[var(--mc-muted)] sm:max-w-[260px]"
                title={selectedDocument?.original_filename ?? ""}
              >
                {selectedDocument?.original_filename ??
                  "No document selected"}
              </span>
            </div>

            <div className="doc-review-foot-divider" aria-hidden="true" />

            {statusControl}

            <div className="doc-review-foot-divider" aria-hidden="true" />

            <div className="flex items-center gap-1 sm:gap-2">
              {pagerControls}
            </div>

            <div className="ml-auto flex items-center gap-1 sm:gap-2">
              {zoomControls}
            </div>
          </footer>
        </section>
      </div>,
      document.body,
    );
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4 mc-fade-in"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="document-viewer-title"
        tabIndex={-1}
        className="
          flex h-[calc(100dvh-1rem)]
          max-h-[calc(100dvh-1rem)]
          min-h-0 w-full max-w-7xl
          flex-col overflow-hidden
          rounded-xl bg-[var(--mc-panel)] shadow-2xl mc-fade-in
          sm:h-[92dvh] sm:max-h-[92dvh]
        "
        onClick={(event) => event.stopPropagation()}
      >
        {/* HEADER: CASE NUMBER */}
        <header className="flex shrink-0 items-center justify-between border-b border-[var(--mc-line)] px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h2
              id="document-viewer-title"
              className="truncate text-lg font-bold text-[var(--mc-text)]"
            >
              {caseNumber}
            </h2>

            <p className="text-xs text-[var(--mc-muted)]">
              Case documents
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="ml-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xl text-[var(--mc-muted)] transition hover:bg-[var(--mc-panel-2)] hover:text-[var(--mc-text)]"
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
              border-b border-[var(--mc-line)] bg-[var(--mc-panel-2)]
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
                border-b border-[var(--mc-line)]
                md:max-h-[100px]
              "
            >
              <div className="flex shrink-0 items-center justify-between px-3 py-1">
                <h3 className="text-xs font-semibold text-[var(--mc-muted)]">
                  Available documents
                </h3>

                <span className="text-xs text-[var(--mc-muted)]">
                  {documents?.length ?? 0}
                </span>
              </div>

              <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-1">
                {isLoading && (
                  <div className="space-y-1 px-1">
                    {[0, 1].map((row) => (
                      <div key={row} className="mc-skeleton h-6 rounded-md" />
                    ))}
                  </div>
                )}

                {isError && (
                  <p className="px-1 text-xs text-[var(--mc-action)]">
                    Could not load documents.
                  </p>
                )}

                {!isLoading &&
                  !isError &&
                  documents?.length === 0 && (
                    <p className="px-1 text-xs text-[var(--mc-muted)]">
                      No documents available.
                    </p>
                  )}

                {documents?.map((document) => (
                  <button
                    key={document.id}
                    type="button"
                    onClick={() =>
                      handleDocumentSelect(document.id)
                    }
                    className={`
                      flex w-full items-center gap-2
                      rounded-md border px-2 py-1
                      text-left transition
                      ${
                        selectedDocumentId === document.id
                          ? "border-[var(--mc-accent)] bg-[var(--mc-active)]"
                          : "border-[var(--mc-line)] bg-[var(--mc-panel)] hover:bg-[var(--mc-panel-2)]"
                      }
                    `}
                  >
                    <FileText
                      size={14}
                      className="shrink-0 text-[var(--mc-muted)]"
                    />

                    <span className="min-w-0 flex-1 truncate text-xs font-medium text-[var(--mc-muted)]">
                      {document.original_filename}
                    </span>

                    <span className="shrink-0 text-[10px] text-[var(--mc-muted)]">
                      {(document.file_size / 1024).toFixed(0)} KB
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* SIDEBAR TABS AND CONTENT */}
            <section className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--mc-panel)]">
              {/* TABS */}
              <div className="flex shrink-0 border-b border-[var(--mc-line)] bg-[var(--mc-panel)]">
                <button
                  type="button"
                  onClick={() => handlePanelChange("comments")}
                  aria-selected={activePanel === "comments"}
                  className={`
                    flex flex-1 items-center justify-center gap-1.5
                    border-b-2 px-2 py-2.5 text-xs font-medium transition
                    ${
                      activePanel === "comments"
                        ? "border-[var(--mc-accent)] text-[var(--mc-accent)]"
                        : "border-transparent text-[var(--mc-muted)] hover:bg-[var(--mc-panel-2)] hover:text-[var(--mc-text)]"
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
                          ? "border-[var(--mc-accent)] text-[var(--mc-accent)]"
                          : "border-transparent text-[var(--mc-muted)] hover:bg-[var(--mc-panel-2)] hover:text-[var(--mc-text)]"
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
                        ? "border-[var(--mc-accent)] text-[var(--mc-accent)]"
                        : "border-transparent text-[var(--mc-muted)] hover:bg-[var(--mc-panel-2)] hover:text-[var(--mc-text)]"
                    }
                  `}
                >
                  <Activity size={14} />
                  Activity
                </button>
              </div>

              {/* PANEL CONTENT */}
              <div className="min-h-0 flex-1 overflow-hidden">
                {/* Keep every panel mounted. Switching tabs must not reset
                    comments drafts or unsaved Intake form values. */}
                <div
                  hidden={activePanel !== "comments"}
                  className="h-full min-h-0 overflow-hidden"
                >
                  <CommentSection
                    caseId={caseId}
                    currentUserId={currentUserId}
                    currentUserRole={currentUserRole}
                  />
                </div>

                {canManageIntake && (
                  <div
                    hidden={activePanel !== "intake"}
                    className="h-full min-h-0 overflow-hidden"
                  >
                    <IntakeForm
                      caseId={caseId}
                      caseNumber={caseNumber}
                      pdfName={selectedDocument?.original_filename}
                    />
                  </div>
                )}

                <div
                  hidden={activePanel !== "activity"}
                  className="h-full min-h-0 overflow-hidden"
                >
                  <ActivityTimeline caseId={caseId} />
                </div>
              </div>
            </section>
          </aside>

          {/* PDF VIEWER */}
          <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-[var(--mc-bg)]">
            {/* PDF TOOLBAR */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--mc-line)] bg-[var(--mc-panel)] px-3 py-2">
              {/* Document name and case status */}
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <div className="flex min-w-0 max-w-full items-center gap-1.5">
                  <FileText
                    size={15}
                    className="shrink-0 text-[var(--mc-muted)]"
                  />

                  <span
                    className="max-w-[180px] truncate text-xs font-medium text-[var(--mc-muted)] sm:max-w-[260px]"
                    title={selectedDocument?.original_filename ?? ""}
                  >
                    {selectedDocument?.original_filename ??
                      "No document selected"}
                  </span>
                </div>

                {statusControl}
              </div>

              {/* PDF navigation */}
              <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                {pagerControls}
              </div>

              {/* Zoom and download */}
              <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                {zoomControls}
              </div>
            </div>

            {/* PDF CANVAS */}
            <div
              ref={viewerRef}
              className="min-h-0 flex-1 overflow-auto p-3 sm:p-4"
            >
              {documentBody}
            </div>
          </main>
        </div>
      </div>
    </div>,
    document.body,
  );
}
