import { useState } from "react";

import {
  Check,
  ChevronDown,
  LoaderCircle,
  Search,
  UserRound,
  X,
  Users,
  UserX,
} from "lucide-react";

import type {
  Assignee,
  UserRole,
} from "../../users/types/user.types";

import type { CaseListItem } from "../types/case.types";

import { useAssignees } from "../../users/hooks/useAssignees";
import { useUpdateCaseAssignment } from "../hooks/useCases";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";

interface AssigneePickerProps {
  caseItem: CaseListItem;
}

const roleLabels: Record<UserRole, string> = {
  SALES: "Sales",
  MANAGER: "Manager",
  ADMIN: "Admin",
};

export function AssigneePicker({
  caseItem,
}: AssigneePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");

  const debouncedSearch = useDebouncedValue(search, 300);

  const assigneesQuery = useAssignees(
    debouncedSearch,
    isOpen,
  );

  const updateAssignment = useUpdateCaseAssignment();

  const currentAssignee = caseItem.assigned_to;

  const currentLabel = caseItem.visible_to_all_sales
    ? "ALL SALES"
    : currentAssignee?.full_name ?? "Unassigned";

  function saveAssignment(
    assignedToId: string | null,
    visibleToAllSales: boolean,
  ) {
    updateAssignment.mutate(
      {
        caseId: caseItem.id,
        payload: {
          assigned_to_id: assignedToId,
          visible_to_all_sales: visibleToAllSales,
        },
      },
      {
        onSuccess: () => {
          setIsOpen(false);
          setSearch("");
        },
      },
    );
  }

  return (
    <div className="relative min-w-48">
      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        disabled={updateAssignment.isPending}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--mc-line)] px-3 py-2 text-left text-sm hover:bg-[var(--mc-panel-2)] disabled:opacity-50"
      >
        <span className="min-w-0">
          <span className="block truncate font-medium">
            {currentLabel}
          </span>

          <span className="block text-xs text-[var(--mc-muted)]">
            {caseItem.visible_to_all_sales
              ? "Visible to all Sales users"
              : currentAssignee
                ? roleLabels[currentAssignee.role]
                : "Not assigned"}
          </span>
        </span>

        <ChevronDown
          size={16}
          className="shrink-0 text-[var(--mc-muted)]"
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)] p-3 shadow-xl mc-fade-in">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">
              Assign case
            </h3>

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setSearch("");
              }}
              className="rounded-md p-1 text-[var(--mc-muted)] hover:bg-[var(--mc-panel-2)]"
              aria-label="Close"
            >
              <X size={16} />
            </button>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              disabled={updateAssignment.isPending}
              onClick={() => saveAssignment(null, true)}
              className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left hover:bg-[var(--mc-panel-2)] ${
                caseItem.visible_to_all_sales
                  ? "border-[var(--mc-accent)]/40 bg-[var(--mc-active)]"
                  : "border-[var(--mc-line)]"
              }`}
            >
              <Users size={19} className="text-[var(--mc-accent)]" />

              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">
                  ALL SALES
                </span>
                <span className="block text-xs text-[var(--mc-muted)]">
                  Allow every Sales user to view this case.
                </span>
              </span>

              {caseItem.visible_to_all_sales && (
                <Check size={17} className="text-[var(--mc-accent)]" />
              )}
            </button>

            <button
              type="button"
              disabled={updateAssignment.isPending}
              onClick={() => saveAssignment(null, false)}
              className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left hover:bg-[var(--mc-panel-2)] ${
                !caseItem.visible_to_all_sales &&
                !caseItem.assigned_to_id
                  ? "border-[var(--mc-accent)]/40 bg-[var(--mc-active)]"
                  : "border-[var(--mc-line)]"
              }`}
            >
              <UserX size={19} className="text-[var(--mc-muted)]" />

              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">
                  Unassigned
                </span>
                <span className="block text-xs text-[var(--mc-muted)]">
                  Only Managers and Admins can view it.
                </span>
              </span>

              {!caseItem.visible_to_all_sales &&
                !caseItem.assigned_to_id && (
                  <Check size={17} className="text-[var(--mc-accent)]" />
                )}
            </button>
          </div>

          <div className="my-3 border-t border-[var(--mc-line)]" />

          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--mc-muted)]">
            Assign to a specific user
          </p>

          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--mc-muted)]"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name, nickname or email..."
              className="w-full rounded-lg border border-[var(--mc-line)] py-2 pl-9 pr-3 text-sm outline-none focus:border-[var(--mc-accent)]"
              autoFocus
            />
          </div>

          <div className="mt-3 max-h-64 overflow-y-auto">
            {debouncedSearch.trim().length < 2 ? (
              <p className="py-5 text-center text-sm text-[var(--mc-muted)]">
                Type at least 2 characters to search.
              </p>
            ) : assigneesQuery.isFetching ? (
              <div className="flex items-center justify-center gap-2 py-5 text-sm text-[var(--mc-muted)]">
                <LoaderCircle size={16} className="animate-spin" />
                Searching users...
              </div>
            ) : assigneesQuery.isError ? (
              <p className="py-5 text-center text-sm text-[var(--mc-action)]">
                Could not load users. Please try again.
              </p>
            ) : assigneesQuery.data?.length === 0 ? (
              <p className="py-5 text-center text-sm text-[var(--mc-muted)]">
                No active users found.
              </p>
            ) : (
              <div className="space-y-1">
                {assigneesQuery.data?.map((user: Assignee) => {
                  const isSelected =
                    user.id === caseItem.assigned_to_id &&
                    !caseItem.visible_to_all_sales;

                  return (
                    <button
                      key={user.id}
                      type="button"
                      disabled={updateAssignment.isPending}
                      onClick={() => saveAssignment(user.id, false)}
                      className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-[var(--mc-panel-2)] disabled:opacity-50"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--mc-panel-2)]">
                        <UserRound size={17} className="text-[var(--mc-muted)]" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {user.full_name}
                        </p>
                        <p className="truncate text-xs text-[var(--mc-muted)]">
                          {user.email}
                        </p>
                        <p className="text-xs text-[var(--mc-muted)]">
                          @{user.nickname} · {roleLabels[user.role]}
                        </p>
                      </div>

                      {isSelected && (
                        <Check
                          size={17}
                          className="shrink-0 text-[var(--mc-accent)]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {updateAssignment.isPending && (
            <div className="mt-2 flex items-center gap-2 text-xs text-[var(--mc-muted)]">
              <LoaderCircle size={13} className="animate-spin" />
              Updating assignment...
            </div>
          )}

          {updateAssignment.isError && (
            <p className="mt-2 text-xs text-[var(--mc-action)]">
              Assignment could not be updated.
            </p>
          )}
        </div>
      )}
    </div>
  );
}