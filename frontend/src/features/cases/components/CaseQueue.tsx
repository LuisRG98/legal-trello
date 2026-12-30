import type {
  CaseListItem,
  CaseStatus,
} from "../types/case.types";

// Kept local (same convention as CaseTable/DocumentViewer) so this file only
// exports a component for react-refresh.
const caseStatusLabels: Record<CaseStatus, string> = {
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

interface CaseQueueProps {
  cases: CaseListItem[];
  total: number;
  isLoading: boolean;
  isError: boolean;
  canSelectCases: boolean;
  selectedCaseIds: string[];
  activeCaseId: string | null;
  onToggleCase: (caseId: string) => void;
  onToggleAllCases: (checked: boolean) => void;
  onActivateCase: (item: CaseListItem) => void;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
  }).format(new Date(value));
}

function assignedLabel(item: CaseListItem) {
  if (item.visible_to_all_sales) {
    return "All sales";
  }

  return item.assigned_to
    ? item.assigned_to.full_name
    : "Unassigned";
}

export default function CaseQueue({
  cases,
  total,
  isLoading,
  isError,
  canSelectCases,
  selectedCaseIds,
  activeCaseId,
  onToggleCase,
  onToggleAllCases,
  onActivateCase,
}: CaseQueueProps) {
  return (
    <nav className="ops-queue" aria-label="Intake queue">
      <div className="ops-queue-head">
        <h2>Intake queue</h2>

        <span className="ops-queue-count">
          {isLoading
            ? "Loading…"
            : `${total} case${total === 1 ? "" : "s"}`}
        </span>

        {canSelectCases && cases.length > 0 && (
          <input
            type="checkbox"
            aria-label="Select all cases on this page"
            checked={cases.every((item) =>
              selectedCaseIds.includes(item.id),
            )}
            onChange={(event) =>
              onToggleAllCases(event.target.checked)
            }
            className="h-4 w-4 rounded border-[var(--mc-line)] accent-[var(--mc-accent)]"
          />
        )}
      </div>

      <div className="ops-rows">
        {isLoading && (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3].map((row) => (
              <div
                key={row}
                className="mc-skeleton h-10 rounded-lg"
              />
            ))}
          </div>
        )}

        {isError && (
          <p
            role="alert"
            className="p-4 text-sm text-[var(--mc-action)]"
          >
            Could not load cases. Please refresh the page or try
            again.
          </p>
        )}

        {!isLoading && !isError && cases.length === 0 && (
          <p className="p-4 text-sm text-[var(--mc-muted)]">
            No cases match the current filters.
          </p>
        )}

        {cases.map((item) => (
          <div
            key={item.id}
            className={`ops-row${
              selectedCaseIds.includes(item.id)
                ? " is-selected"
                : ""
            }${
              activeCaseId === item.id ? " is-active" : ""
            }`}
          >
            {canSelectCases && (
              <input
                type="checkbox"
                aria-label={`Select case ${item.case_number}`}
                checked={selectedCaseIds.includes(item.id)}
                onChange={() => onToggleCase(item.id)}
                className="h-4 w-4 rounded border-[var(--mc-line)] accent-[var(--mc-accent)]"
              />
            )}

            <button
              type="button"
              className="ops-row-main"
              aria-pressed={activeCaseId === item.id}
              onClick={() => onActivateCase(item)}
            >
              <span className="ops-row-id">
                {item.case_number}
              </span>

              <span
                className={`ops-row-status ops-st-${item.status_code.toLowerCase()}`}
              >
                {caseStatusLabels[item.status_code]}
              </span>

              <span className="ops-row-meta">
                {item.location ?? "No location"} ·{" "}
                {assignedLabel(item)} ·{" "}
                {formatDate(item.created_at)}
              </span>
            </button>
          </div>
        ))}
      </div>
    </nav>
  );
}
