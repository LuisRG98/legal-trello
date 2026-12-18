
import { useState } from "react";
import {
  Check,
  MapPin,
  X,
} from "lucide-react";

import type { CaseLocation } from "../types/case.types";

import { useBulkUpdateCaseLocation } from "../hooks/useCases";

interface Props {
  caseIds: string[];
  onComplete: () => void;
}

const locations: CaseLocation[] = [
  "Indianapolis",
  "Oklahoma",
  "Santa Fe",
];

export default function BulkCaseLocation({
  caseIds,
  onComplete,
}: Props) {
  const [location, setLocation] = useState<CaseLocation | "">("");

  const mutation = useBulkUpdateCaseLocation();

  function handleSubmit() {
    if (caseIds.length === 0 || mutation.isPending) {
      return;
    }

    mutation.mutate(
      {
        case_ids: caseIds,
        location: location || null,
      },
      {
        onSuccess: () => {
          setLocation("");
          onComplete();
        },
      },
    );
  }

  return (
    <section className="rounded-xl border border-blue-200 bg-blue-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <MapPin size={17} className="text-blue-700" />

            <h3 className="text-sm font-semibold text-slate-900">
              Bulk location update
            </h3>
          </div>

          <p className="mt-1 text-xs text-slate-600">
            {caseIds.length} case(s) selected.
          </p>
        </div>

        <button
          type="button"
          onClick={onComplete}
          disabled={mutation.isPending}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 disabled:opacity-50"
        >
          <X size={14} />
          Clear selection
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <select
          value={location}
          onChange={(event) =>
            setLocation(event.target.value as CaseLocation | "")
          }
          disabled={mutation.isPending}
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
        >
          <option value="">No location</option>

          {locations.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={mutation.isPending}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-50"
        >
          <Check size={16} />

          {mutation.isPending
            ? "Updating..."
            : "Apply location"}
        </button>
      </div>

      {mutation.isError && (
        <p role="alert" className="mt-2 text-xs text-red-700">
          Could not update the selected cases. Please try again.
        </p>
      )}
    </section>
  );
}
