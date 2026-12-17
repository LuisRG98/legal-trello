import type {
  CaseStatus,
  CaseLocation,
} from "../types/case.types";

interface CaseFiltersProps {
  caseNumber: string;
  status: CaseStatus | "";
  location: CaseLocation | "";
  onCaseNumberChange: (value: string) => void;
  onStatusChange: (value: CaseStatus | "") => void;
  onLocationChange: (value: CaseLocation | "") => void;
}

export default function CaseFilters({
  caseNumber,
  status,
  location,
  onCaseNumberChange,
  onStatusChange,
  onLocationChange,
}: CaseFiltersProps) {
  return (
    <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-3">
      <input
        type="search"
        value={caseNumber}
        onChange={(event) =>
          onCaseNumberChange(event.target.value)
        }
        placeholder="Search by case number..."
        className="min-w-0 rounded-lg border border-slate-300 px-4 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />

      <select
        value={status}
        onChange={(event) =>
          onStatusChange(event.target.value as CaseStatus | "")
        }
        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm outline-none focus:border-blue-500"
      >
        <option value="">All statuses</option>
        <option value="PENDING">Pending</option>
        <option value="IN_PROGRESS">In Progress</option>
        <option value="IN_REVIEW">In Review</option>
        <option value="COMPLETED">Completed</option>
        <option value="DROP">Drop</option>
        <option value="HIT_AND_RUN">Hit &amp; Run</option>
        <option value="VM">VM</option>
        <option value="NOT_INTERESTED">Not interested</option>
      </select>

      <select
        value={location}
        onChange={(event) =>
          onLocationChange(event.target.value as CaseLocation | "")
        }
        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm outline-none focus:border-blue-500"
      >
        <option value="">All locations</option>
        <option value="Indianapolis">Indianapolis</option>
        <option value="Oklahoma">Oklahoma</option>
        <option value="Santa Fe">Santa Fe</option>
      </select>
    </div>
  );
}