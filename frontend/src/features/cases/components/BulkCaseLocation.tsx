
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../../lib/api";
import {
  Check,
  MapPin,
  X,
} from "lucide-react";

import type { CaseLocation } from "../types/case.types";
import type { LocationOption } from "../../locations/types";

import { useBulkUpdateCaseLocation } from "../hooks/useCases";

interface Props {
  caseIds: string[];
  onComplete: () => void;
}

export default function BulkCaseLocation({
  caseIds,
  onComplete,
}: Props) {
  const [location, setLocation] = useState<CaseLocation | "">("");

  const locationsQuery = useQuery({ queryKey: ["active-locations"], queryFn: async () => (await api.get<LocationOption[]>("/locations")).data });
  const locations = locationsQuery.data ?? [];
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
    <section className="rounded-xl border border-[var(--mc-line)] bg-[var(--mc-active)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <MapPin size={17} className="text-[var(--mc-accent)]" />

            <h3 className="text-sm font-semibold text-[var(--mc-text)]">
              Bulk location update
            </h3>
          </div>

          <p className="mt-1 text-xs text-[var(--mc-muted)]">
            {caseIds.length} case(s) selected.
          </p>
        </div>

        <button
          type="button"
          onClick={onComplete}
          disabled={mutation.isPending}
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--mc-muted)] hover:text-[var(--mc-text)] disabled:opacity-50"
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
          className="min-w-0 flex-1 rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel)] px-3 py-2.5 text-sm"
        >
          <option value="">No location</option>

          {locations.map((item) => (
            <option key={item.id} value={item.name}>
              {item.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={mutation.isPending}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--mc-action)] px-4 py-2.5 text-sm font-semibold text-[var(--mc-action-ink)] hover:brightness-105 disabled:cursor-wait disabled:opacity-50"
        >
          <Check size={16} />

          {mutation.isPending
            ? "Updating..."
            : "Apply location"}
        </button>
      </div>

      {mutation.isError && (
        <p role="alert" className="mt-2 text-xs text-[var(--mc-action)]">
          Could not update the selected cases. Please try again.
        </p>
      )}
    </section>
  );
}
