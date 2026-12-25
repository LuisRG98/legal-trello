
import { useState } from "react";

import type { CaseListItem } from "../types/case.types";
import { useAssignees } from "../../users/hooks/useAssignees";
import { useUpdateCaseAssignment } from "../hooks/useCases";

import type {
  Assignee,
  UserRole,
} from "../../users/types/user.types";

interface CaseAssignmentSelectProps {
  caseItem: CaseListItem;
}

const roleLabels: Record<UserRole, string> = {
  SALES: "Sales",
  MANAGER: "Manager",
  ADMIN: "Admin",
};

export default function CaseAssignmentSelect({
  caseItem,
}: CaseAssignmentSelectProps) {
  const [search, setSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState(
    caseItem.assigned_to_id ?? ""
  );

  const normalizedSearch = search.trim();

  const {
    data: assignees = [],
    isLoading: isLoadingAssignees,
    isError: isAssigneesError,
  } = useAssignees(normalizedSearch, true);

  const updateAssignment = useUpdateCaseAssignment();

  const handleAssignmentChange = (newUserId: string) => {
    setSelectedUserId(newUserId);

    updateAssignment.mutate(
      {
        caseId: caseItem.id,
        payload: {
          assigned_to_id: newUserId || null,
          visible_to_all_sales: false,
        },
      },
      {
        onError: () => {
          setSelectedUserId(caseItem.assigned_to_id ?? "");
        },
      }
    );
  };

  return (
    <div className="min-w-52 space-y-2">
      <input
        type="text"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search users..."
        className="w-full rounded-lg border border-[var(--mc-line)] px-3 py-2 text-sm outline-none transition focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/30"
      />

      {normalizedSearch.length < 2 && (
        <p className="text-xs text-[var(--mc-muted)]">
          Enter at least 2 characters to search.
        </p>
      )}

      {isLoadingAssignees && (
        <p className="text-xs text-[var(--mc-muted)]">
          Searching users...
        </p>
      )}

      {isAssigneesError && (
        <p className="text-xs text-[var(--mc-action)]">
          Unable to load users.
        </p>
      )}

      {normalizedSearch.length >= 2 &&
        !isLoadingAssignees &&
        !isAssigneesError && (
          <div className="max-h-40 overflow-y-auto rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel)] shadow-sm">
            {assignees.length === 0 ? (
              <p className="p-3 text-xs text-[var(--mc-muted)]">
                No users found.
              </p>
            ) : (
              assignees.map((assignee: Assignee) => (
                <button
                  key={assignee.id}
                  type="button"
                  disabled={updateAssignment.isPending}
                  onClick={() => handleAssignmentChange(assignee.id)}
                  className={`block w-full px-3 py-2 text-left text-sm transition hover:bg-[var(--mc-panel-2)] disabled:opacity-50 ${
                    selectedUserId === assignee.id
                      ? "bg-[var(--mc-active)]"
                      : ""
                  }`}
                >
                  <span className="block font-medium text-[var(--mc-muted)]">
                    {assignee.full_name}
                  </span>

                  <span className="text-xs text-[var(--mc-muted)]">
                    {roleLabels[assignee.role] ?? assignee.role}
                  </span>
                </button>
              ))
            )}
          </div>
        )}

      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs text-[var(--mc-muted)]">
          {selectedUserId
            ? `Assigned user: ${caseItem.assigned_to?.full_name ?? selectedUserId}`
            : "Unassigned"}
        </p>

        {selectedUserId && (
          <button
            type="button"
            disabled={updateAssignment.isPending}
            onClick={() => handleAssignmentChange("")}
            className="shrink-0 text-xs font-medium text-[var(--mc-action)] hover:text-[var(--mc-action)] disabled:opacity-50"
          >
            Remove
          </button>
        )}
      </div>

      {updateAssignment.isPending && (
        <p className="text-xs text-[var(--mc-accent)]">
          Saving assignment...
        </p>
      )}

      {updateAssignment.isError && (
        <p className="text-xs text-[var(--mc-action)]">
          Assignment failed. Please try again.
        </p>
      )}
    </div>
  );
}
