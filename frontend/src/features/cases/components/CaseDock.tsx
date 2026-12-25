import type {
  CaseListItem,
  CaseStatus,
} from "../types/case.types";

// Kept local (same convention as CaseTable/DocumentViewer) so this file only
// exports a component for react-refresh.
const caseStatusLabels: Record<CaseStatus, string> = {
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  IN_REVIEW: "In Review",
  COMPLETED: "Completed",
  DROP: "Drop",
  HIT_AND_RUN: "Hit & Run",
  VM: "VM",
  NOT_INTERESTED: "Not interested",
};

const STATUS_ORDER: CaseStatus[] = [
  "PENDING",
  "IN_PROGRESS",
  "IN_REVIEW",
  "COMPLETED",
  "DROP",
  "HIT_AND_RUN",
  "VM",
  "NOT_INTERESTED",
];

interface CaseDockProps {
  activeCase: CaseListItem | null;
  canUpdateStatus: boolean;
  canUpload: boolean;
  isUpdatingStatus: boolean;
  onStatusChange: (caseId: string, status: CaseStatus) => void;
  onOpenDocuments: () => void;
  onOpenUpload: () => void;
}

export default function CaseDock({
  activeCase,
  canUpdateStatus,
  canUpload,
  isUpdatingStatus,
  onStatusChange,
  onOpenDocuments,
  onOpenUpload,
}: CaseDockProps) {
  const hasActiveCase = activeCase !== null;

  return (
    <footer
      className="ops-dock mc-fade-in"
      aria-label={
        activeCase
          ? `Persistent case tools for ${activeCase.case_number}`
          : "Case tools"
      }
    >
      <span className="ops-dock-label">Case tools</span>

      {/* Status applies ONLY to the active case, never to the bulk
          selection managed by the queue checkboxes. */}
      <div
        className="ops-seg"
        role="group"
        aria-label={
          activeCase
            ? `Change status for ${activeCase.case_number}`
            : "Case status"
        }
      >
        {STATUS_ORDER.map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={activeCase?.status_code === status}
            disabled={
              !hasActiveCase ||
              !canUpdateStatus ||
              isUpdatingStatus
            }
            onClick={() => {
              if (!activeCase) return;

              onStatusChange(activeCase.id, status);
            }}
          >
            {caseStatusLabels[status]}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="ops-btn"
        aria-haspopup="dialog"
        disabled={!hasActiveCase}
        onClick={onOpenDocuments}
      >
        Review documents
      </button>

      {canUpload && (
        <button
          type="button"
          className="ops-btn ops-btn-primary"
          aria-haspopup="dialog"
          onClick={onOpenUpload}
        >
          Upload PDFs
        </button>
      )}

      <span className="ops-dock-hint">
        {activeCase
          ? "The dock stays put on every case — tools don't move as you work."
          : "Select a case from the queue to enable its tools."}
      </span>
    </footer>
  );
}
