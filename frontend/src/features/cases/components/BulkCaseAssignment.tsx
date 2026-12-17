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
    <section className="rounded-xl border border-blue-200 bg-blue-50 p-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-semibold text-slate-900">
            Bulk assignment
          </h3>
          <p className="text-sm text-slate-600">
            {caseIds.length} case(s) selected.
          </p>
        </div>

        <button
          type="button"
          onClick={onComplete}
          disabled={bulkMutation.isPending}
          className="text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          Clear selection
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        <button
          type="button"
          disabled={bulkMutation.isPending}
          onClick={() => updateAssignment(null, true)}
          className="flex items-center justify-center gap-2 rounded-lg border border-blue-300 bg-white px-4 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
        >
          <Users size={17} />
          Assign to ALL SALES
        </button>

        <button
          type="button"
          disabled={bulkMutation.isPending}
          onClick={() => updateAssignment(null, false)}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
        >
          <UserX size={17} />
          Remove assignment
        </button>

        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-3 text-slate-400"
          />

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search user to assign..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {debouncedSearch.trim().length >= 2 && (
        <div className="mt-2 max-h-52 overflow-y-auto rounded-lg border border-slate-200 bg-white">
          {assigneesQuery.isFetching ? (
            <div className="flex items-center justify-center gap-2 p-4 text-sm text-slate-500">
              <LoaderCircle size={16} className="animate-spin" />
              Searching users...
            </div>
          ) : assigneesQuery.isError ? (
            <p className="p-4 text-sm text-red-600">
              Could not search users.
            </p>
          ) : assigneesQuery.data?.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">
              No active users found.
            </p>
          ) : (
            assigneesQuery.data?.map((user: Assignee) => (
              <button
                key={user.id}
                type="button"
                disabled={bulkMutation.isPending}
                onClick={() => updateAssignment(user.id, false)}
                className="flex w-full items-center justify-between border-b border-slate-100 px-4 py-3 text-left hover:bg-blue-50 disabled:opacity-50"
              >
                <span>
                  <span className="block text-sm font-medium text-slate-800">
                    {user.full_name}
                  </span>
                  <span className="block text-xs text-slate-500">
                    {user.email} · {user.role}
                  </span>
                </span>

                <Check size={17} className="text-blue-600" />
              </button>
            ))
          )}
        </div>
      )}

      {bulkMutation.isPending && (
        <p className="mt-3 flex items-center gap-2 text-sm text-blue-700">
          <LoaderCircle size={16} className="animate-spin" />
          Updating selected cases...
        </p>
      )}

      {bulkMutation.isError && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          The selected cases could not be updated. Please try again.
        </p>
      )}
    </section>
  );
}