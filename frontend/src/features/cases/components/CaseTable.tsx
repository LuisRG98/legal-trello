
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
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  IN_PROGRESS: "bg-blue-50 text-blue-700 ring-blue-200",
  IN_REVIEW: "bg-purple-50 text-purple-700 ring-purple-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  DROP: "bg-rose-50 text-rose-700 ring-rose-200",
  HIT_AND_RUN: "bg-orange-50 text-orange-700 ring-orange-200",
  VM: "bg-cyan-50 text-cyan-700 ring-cyan-200",
  NOT_INTERESTED: "bg-slate-100 text-slate-600 ring-slate-200",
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
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <FileText
          size={30}
          className="mx-auto text-slate-300"
        />

        <h3 className="mt-3 text-sm font-semibold text-slate-800">
          No cases found
        </h3>

        <p className="mt-1 text-sm text-slate-500">
          Try adjusting your filters.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1050px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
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
                    className="h-4 w-4 rounded border-slate-300"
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

          <tbody className="divide-y divide-slate-100">
            {cases.map((item) => (
              <tr
                key={item.id}
                className={`transition-colors hover:bg-slate-50 ${
                  selectedCaseIds.includes(item.id)
                    ? "bg-blue-50/60"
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
                      className="h-4 w-4 rounded border-slate-300"
                    />
                  </td>
                )}

                <td className="px-4 py-3">
                  <span className="font-semibold text-slate-800">
                    {item.case_number}
                  </span>
                </td>

                <td className="px-4 py-3">
                  {canChangeLocation ? (
                    <CaseLocationSelect caseItem={item} />
                  ) : (
                    <span className="text-xs text-slate-600">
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
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                      ALL SALES
                    </span>
                  ) : item.assigned_to ? (
                    <div>
                      <p className="text-xs font-medium text-slate-800">
                        {item.assigned_to.full_name}
                      </p>

                      <p className="text-xs text-slate-400">
                        {roleLabels[item.assigned_to.role] ??
                          item.assigned_to.role}
                      </p>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">
                      Unassigned
                    </span>
                  )}
                </td>

                <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                  {formatDate(item.created_at)}
                </td>

                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onViewDocuments(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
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
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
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
