
import { MapPin } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import api from "../../../lib/api";

import type {
  CaseListItem,
  CaseLocation,
} from "../types/case.types";
import type { LocationOption } from "../../locations/types";

import { useUpdateCaseLocation } from "../hooks/useCases";

interface Props {
  caseItem: CaseListItem;
}

export default function CaseLocationSelect({
  caseItem,
}: Props) {
  const locationsQuery = useQuery({ queryKey: ["active-locations"], queryFn: async () => (await api.get<LocationOption[]>("/locations")).data });
  const locations = locationsQuery.data ?? [];
  const mutation = useUpdateCaseLocation();

  function handleChange(value: string) {
    const location = value
      ? (value as CaseLocation)
      : null;

    if (location === caseItem.location) {
      return;
    }

    mutation.mutate({
      caseId: caseItem.id,
      payload: { location },
    });
  }

  return (
    <div className="min-w-36">
      <div className="flex items-center gap-2">
        <MapPin size={14} className="shrink-0 text-[var(--mc-muted)]" />

        <select
          value={caseItem.location ?? ""}
          onChange={(event) => handleChange(event.target.value)}
          disabled={mutation.isPending}
          aria-label={`Change location for ${caseItem.case_number}`}
          className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel)] px-2 py-2 text-xs font-medium text-[var(--mc-muted)] outline-none transition focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/30 disabled:cursor-wait disabled:opacity-60"
        >
          <option value="">No location</option>

          {locations.map((location) => (
            <option key={location.id} value={location.name}>
              {location.name}
            </option>
          ))}
        </select>
      </div>

      {mutation.isPending && (
        <p className="mt-1 text-xs text-[var(--mc-accent)]">
          Saving...
        </p>
      )}

      {mutation.isError && (
        <p role="alert" className="mt-1 text-xs text-[var(--mc-action)]">
          Could not update location.
        </p>
      )}
    </div>
  );
}
