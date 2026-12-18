
import { MapPin } from "lucide-react";

import type {
  CaseListItem,
  CaseLocation,
} from "../types/case.types";

import { useUpdateCaseLocation } from "../hooks/useCases";

interface Props {
  caseItem: CaseListItem;
}

const locations: CaseLocation[] = [
  "Indianapolis",
  "Oklahoma",
  "Santa Fe",
];

export default function CaseLocationSelect({
  caseItem,
}: Props) {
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
        <MapPin size={14} className="shrink-0 text-slate-400" />

        <select
          value={caseItem.location ?? ""}
          onChange={(event) => handleChange(event.target.value)}
          disabled={mutation.isPending}
          aria-label={`Change location for ${caseItem.case_number}`}
          className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-medium text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-wait disabled:opacity-60"
        >
          <option value="">No location</option>

          {locations.map((location) => (
            <option key={location} value={location}>
              {location}
            </option>
          ))}
        </select>
      </div>

      {mutation.isPending && (
        <p className="mt-1 text-xs text-blue-600">
          Saving...
        </p>
      )}

      {mutation.isError && (
        <p role="alert" className="mt-1 text-xs text-red-600">
          Could not update location.
        </p>
      )}
    </div>
  );
}
