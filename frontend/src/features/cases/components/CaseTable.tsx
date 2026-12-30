
import type {
  CaseListItem,
  CaseStatus,
} from "../types/case.types";

import { AssigneePicker } from "./AssigneePicker";
import CaseLocationSelect from "./CaseLocationSelect";

import {
  FileText,
  Trash2,
} from "lucide-react";

interface CaseTableProps {
  cases: CaseListItem[];
  canManageAssignments: boolean;
  canChangeLocation: boolean;
  canUpdateStatus: boolean;
  canSelectCases: boolean;
  canDeleteCases: boolean;
  selectedCaseIds: string[];
  onToggleCase: (caseId: string) => void;
  onToggleAllCases: (checked: boolean) => void;
  onDeleteCase: (caseId: string, caseNumber: string) => void;
  isDeleting: boolean;
  onViewDocuments: (caseId: string) => void;
  onStatusChange: (caseId: string, status: CaseStatus) => void;
  updatingCaseId?: string;
}

const statusStyles: Record<CaseStatus, string> = {
  SIGNED: "bg-[var(--mc-accent)]/15 text-[var(--mc-accent)] ring-[var(--mc-accent)]/30",
  DROPPED: "bg-rose-400/15 text-rose-300 ring-rose-300/30",
  NOT_INTERESTED: "bg-[var(--mc-panel-2)] text-[var(--mc-muted)] ring-[var(--mc-line)]",
  OK_TO_CALL: "bg-sky-400/15 text-sky-300 ring-sky-300/30",
  WRONG_NUMBERS: "bg-orange-400/15 text-orange-300 ring-orange-300/30",
  PARKED_CAR_1_VEHICLE: "bg-blue-400/15 text-blue-300 ring-blue-300/30",
  BRAND_NEW_CAR: "bg-indigo-400/15 text-indigo-300 ring-indigo-300/30",
  HIT_AND_RUN: "bg-cyan-400/15 text-cyan-300 ring-cyan-300/30",
  TOO_OLD: "bg-slate-400/15 text-slate-300 ring-slate-300/30",
  NO_INSURANCE: "bg-violet-400/15 text-violet-300 ring-violet-300/30",
};

const statusLabels: Record<CaseStatus, string> = {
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

const statusLabels: Record<CaseStatus, string> = {
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  IN_REVIEW: "In Review",
  COMPLETED: "Completed",
  DROP: "Drop",
  HIT_AND_RUN: "Hit & Run",
  VM: "VM",
  NOT_INTERESTED: "Not interested",
};

const roleLabels: Record<string, string> = {
  SALES: "Sales",
  MANAGER: "Manager",
  ADMIN: "Admin",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
  }).format(new Date(value));
}

export default function CaseTable({
  cases,
  canManageAssignments,
  canChangeLocation,
  canUpdateStatus,
  canSelectCases,
  canDeleteCases,
  selectedCaseIds,
  onToggleCase,
  onToggleAllCases,
  onDeleteCase,
  isDeleting,
  onViewDocuments,
  onStatusChange,
  updatingCaseId,
}: CaseTableProps) {
  if (cases.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--mc-line)] bg-[var(--mc-panel)] px-6 py-14 text-center">
        <FileText
          size={30}
          className="mx-auto text-[var(--mc-muted)]"
        />

        <h3 className="mt-3 text-sm font-semibold text-[var(--mc-text)]">
          No cases found
        </h3>

        <p className="mt-1 text-sm text-[var(--mc-muted)]">
          Try adjusting your filters.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)] shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1050px] text-left text-sm">
          <thead className="border-b border-[var(--mc-line)] bg-[var(--mc-panel-2)]">
            <tr className="text-[11px] font-semibold uppercase tracking-wider text-[var(--mc-muted)]">
              {canSelectCases && (
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all cases on this page"
                    checked={
                      cases.length > 0 &&
                      cases.every((item) =>
                        selectedCaseIds.includes(item.id)
                      )
                    }
                    onChange={(event) =>
                      onToggleAllCases(event.target.checked)
                    }
                    className="h-4 w-4 rounded border-[var(--mc-line)] accent-[var(--mc-accent)]"
                  />
                </th>
              )}

              <th className="px-4 py-3">Case</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Assigned to</th>
              <th className="px-4 py-3">Created</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--mc-line)]">
            {cases.map((item) => (
              <tr
                key={item.id}
                className={`transition-colors hover:bg-[var(--mc-panel-2)] ${
                  selectedCaseIds.includes(item.id)
                    ? "bg-[var(--mc-active)]/60"
                    : ""
                }`}
              >
                {canSelectCases && (
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label={`Select case ${item.case_number}`}
                      checked={selectedCaseIds.includes(item.id)}
                      onChange={() => onToggleCase(item.id)}
                      className="h-4 w-4 rounded border-[var(--mc-line)] accent-[var(--mc-accent)]"
                    />
                  </td>
                )}

                <td className="px-4 py-3">
                  <span className="font-semibold text-[var(--mc-text)]">
                    {item.case_number}
                  </span>
                </td>

                <td className="px-4 py-3">
                  {canChangeLocation ? (
                    <CaseLocationSelect caseItem={item} />
                  ) : (
                    <span className="text-xs text-[var(--mc-muted)]">
                      {item.location ?? "No location"}
                    </span>
                  )}
                </td>

                <td className="px-4 py-3">
                  {canUpdateStatus ? (
                    <select
                      aria-label={`Change status for ${item.case_number}`}
                      value={item.status_code}
                      disabled={updatingCaseId === item.id}
                      onChange={(event) =>
                        onStatusChange(
                          item.id,
                          event.target.value as CaseStatus,
                        )
                      }
                      className={`max-w-36 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset outline-none disabled:opacity-50 ${
                        statusStyles[item.status_code]
                      }`}
                    >
                      {Object.entries(statusLabels).map(
                        ([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ),
                      )}
                    </select>
                  ) : (
                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${
                        statusStyles[item.status_code]
                      }`}
                    >
                      {statusLabels[item.status_code]}
                    </span>
                  )}
                </td>

                <td className="px-4 py-3">
                  {canManageAssignments ? (
                    <AssigneePicker caseItem={item} />
                  ) : item.visible_to_all_sales ? (
                    <span className="rounded-full bg-[var(--mc-active)] px-2.5 py-1 text-xs font-semibold text-[var(--mc-accent)]">
                      ALL SALES
                    </span>
                  ) : item.assigned_to ? (
                    <div>
                      <p className="text-xs font-medium text-[var(--mc-text)]">
                        {item.assigned_to.full_name}
                      </p>

                      <p className="text-xs text-[var(--mc-muted)]">
                        {roleLabels[item.assigned_to.role] ??
                          item.assigned_to.role}
                      </p>
                    </div>
                  ) : (
                    <span className="text-xs text-[var(--mc-muted)]">
                      Unassigned
                    </span>
                  )}
                </td>

                <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--mc-muted)]">
                  {formatDate(item.created_at)}
                </td>

                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onViewDocuments(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--mc-line)] px-3 py-2 text-xs font-medium text-[var(--mc-muted)] transition hover:border-[var(--mc-accent)]/40 hover:bg-[var(--mc-panel-2)] hover:text-[var(--mc-text)]"
                    >
                      <FileText size={14} />
                      Documents
                    </button>

                    {canDeleteCases && (
                      <button
                        type="button"
                        onClick={() =>
                          onDeleteCase(item.id, item.case_number)
                        }
                        disabled={isDeleting}
                        aria-label={`Delete case ${item.case_number}`}
                        title="Delete case"
                        className="rounded-lg p-2 text-[var(--mc-muted)] transition hover:bg-[var(--mc-action)]/10 hover:text-[var(--mc-action)] disabled:opacity-50"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
