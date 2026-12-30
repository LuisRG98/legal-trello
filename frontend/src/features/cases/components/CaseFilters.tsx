import type {
  CaseStatus,
  CaseLocation,
} from "../types/case.types";

interface CaseFiltersProps {
  caseNumber: string;
  status: CaseStatus | "";
  location: string;
  locations: string[];
  onCaseNumberChange: (value: string) => void;
  onStatusChange: (value: CaseStatus | "") => void;
  onLocationChange: (value: CaseLocation | "") => void;
}

export default function CaseFilters({
  caseNumber,
  status,
  location,
  locations,
  onCaseNumberChange,
  onStatusChange,
  onLocationChange,
}: CaseFiltersProps) {
  return (
    <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)] p-4 md:grid-cols-3">
      <input
        type="search"
        value={caseNumber}
        onChange={(event) =>
          onCaseNumberChange(event.target.value)
        }
        placeholder="Search by case number..."
        className="min-w-0 rounded-lg border border-[var(--mc-line)] px-4 py-2 text-sm outline-none focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/30"
      />

      <select
        value={status}
        onChange={(event) =>
          onStatusChange(event.target.value as CaseStatus | "")
        }
        className="rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel)] px-4 py-2 text-sm outline-none focus:border-[var(--mc-accent)]"
      >
        <option value="">All statuses</option>
        <option value="SIGNED">Signed</option>
        <option value="DROPPED">Dropped</option>
        <option value="NOT_INTERESTED">Not Interested</option>
        <option value="OK_TO_CALL">Ok to Call</option>
        <option value="WRONG_NUMBERS">Wrong Numbers</option>
        <option value="PARKED_CAR_1_VEHICLE">Parked Car/ 1 Vehicle</option>
        <option value="BRAND_NEW_CAR">Brand New Car</option>
        <option value="HIT_AND_RUN">Hit &amp; Run</option>
        <option value="TOO_OLD">Too Old</option>
        <option value="NO_INSURANCE">No Insurance</option>
      </select>

      <select
        value={location}
        onChange={(event) =>
          onLocationChange(event.target.value as CaseLocation | "")
        }
        className="rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel)] px-4 py-2 text-sm outline-none focus:border-[var(--mc-accent)]"
      >
        <option value="">All locations</option>
        {locations.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
    </div>
  );
}