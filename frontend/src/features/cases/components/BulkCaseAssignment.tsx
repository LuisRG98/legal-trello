import { useState } from "react";
import {
  Check,
  LoaderCircle,
  Search,
  Users,
  UserX,
} from "lucide-react";

import { useAssignees } from "../../users/hooks/useAssignees";
import { useBulkUpdateCaseAssignment } from "../hooks/useCases";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";

import type { Assignee } from "../../users/types/user.types";

interface BulkCaseAssignmentProps {
  caseIds: string[];
  onComplete: () => void;
}

export default function BulkCaseAssignment({
  caseIds,
  onComplete,
}: BulkCaseAssignmentProps) {
  const [search, setSearch] = useState("");

  const debouncedSearch = useDebouncedValue(search, 300);

  const assigneesQuery = useAssignees(
    debouncedSearch,
    true,
  );

  const bulkMutation = useBulkUpdateCaseAssignment();

  function updateAssignment(
    assignedToId: string | null,
    visibleToAllSales: boolean,
  ) {
    if (caseIds.length === 0 || bulkMutation.isPending) {
      return;
    }

    bulkMutation.mutate(
      {
        case_ids: caseIds,
        assigned_to_id: assignedToId,
        visible_to_all_sales: visibleToAllSales,
      },
      {
        onSuccess: () => {
          setSearch("");
          onComplete();
        },
      },
    );
  }

  return (
    <section className="rounded-xl border border-[var(--mc-line)] bg-[var(--mc-active)] p-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-semibold text-[var(--mc-text)]">
            Bulk assignment
          </h3>
          <p className="text-sm text-[var(--mc-muted)]">
            {caseIds.length} case(s) selected.
          </p>
        </div>

        <button
          type="button"
          onClick={onComplete}
          disabled={bulkMutation.isPending}
          className="text-sm font-medium text-[var(--mc-muted)] hover:text-[var(--mc-text)]"
        >
          Clear selection
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        <button
          type="button"
          disabled={bulkMutation.isPending}
          onClick={() => updateAssignment(null, true)}
          className="flex items-center justify-center gap-2 rounded-lg border border-[var(--mc-accent)]/40 bg-[var(--mc-panel)] px-4 py-3 text-sm font-semibold text-[var(--mc-accent)] hover:bg-[var(--mc-active)] disabled:opacity-50"
        >
          <Users size={17} />
          Assign to ALL SALES
        </button>

        <button
          type="button"
          disabled={bulkMutation.isPending}
          onClick={() => updateAssignment(null, false)}
          className="flex items-center justify-center gap-2 rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel)] px-4 py-3 text-sm font-semibold text-[var(--mc-muted)] hover:bg-[var(--mc-panel-2)] disabled:opacity-50"
        >
          <UserX size={17} />
          Remove assignment
        </button>

        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-3 text-[var(--mc-muted)]"
          />

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search user to assign..."
            className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel)] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[var(--mc-accent)]"
          />
        </div>
      </div>

      {debouncedSearch.trim().length >= 2 && (
        <div className="mt-2 max-h-52 overflow-y-auto rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel)] mc-fade-in">
          {assigneesQuery.isFetching ? (
            <div className="flex items-center justify-center gap-2 p-4 text-sm text-[var(--mc-muted)]">
              <LoaderCircle size={16} className="animate-spin" />
              Searching users...
            </div>
          ) : assigneesQuery.isError ? (
            <p className="p-4 text-sm text-[var(--mc-action)]">
              Could not search users.
            </p>
          ) : assigneesQuery.data?.length === 0 ? (
            <p className="p-4 text-sm text-[var(--mc-muted)]">
              No active users found.
            </p>
          ) : (
            assigneesQuery.data?.map((user: Assignee) => (
              <button
                key={user.id}
                type="button"
                disabled={bulkMutation.isPending}
                onClick={() => updateAssignment(user.id, false)}
                className="flex w-full items-center justify-between border-b border-[var(--mc-line)] px-4 py-3 text-left hover:bg-[var(--mc-panel-2)] disabled:opacity-50"
              >
                <span>
                  <span className="block text-sm font-medium text-[var(--mc-text)]">
                    {user.full_name}
                  </span>
                  <span className="block text-xs text-[var(--mc-muted)]">
                    {user.email} · {user.role}
                  </span>
                </span>

                <Check size={17} className="text-[var(--mc-accent)]" />
              </button>
            ))
          )}
        </div>
      )}

      {bulkMutation.isPending && (
        <p className="mt-3 flex items-center gap-2 text-sm text-[var(--mc-accent)]">
          <LoaderCircle size={16} className="animate-spin" />
          Updating selected cases...
        </p>
      )}

      {bulkMutation.isError && (
        <p role="alert" className="mt-3 text-sm text-[var(--mc-action)]">
          The selected cases could not be updated. Please try again.
        </p>
      )}
    </section>
  );
}