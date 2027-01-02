
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ClipboardCopy,
  Check,
} from "lucide-react";

import { caseService } from "../services/caseService";
import api from "../../../lib/api";

import type {
  CaseIntake,
  CaseIntakePayload,
} from "../types/case-intake.types";

type FieldKey = keyof CaseIntakePayload;

const EMPTY_INTAKE: CaseIntakePayload = {
  clinic_id: null,
  law_firm_id: null,
  name: "",
  client_ph: "",
  email: "",
  marital_status: "",
  ssn: "",

  health_insurance: "",
  insurance_member_id: "",

  missed_days_of_work: "",
  employer: "",
  position_title: "",
  hours_per_week: "",

  date_of_loss: null,
  date_of_birth: null,
  ambulance: "",
  injuries: "",
  vehicle_drivable: "",
  vehicle_location: "",

  medical_provider: "",
  treatment: "",
  willing_to_receive_treatment: "",

  passengers: "",
  address: "",

  emergency_contact_name: "",
  emergency_contact_relationship: "",
  emergency_contact_phone: "",

  appointment_date: null,
  appointment_time: "",
  uber_required: "",

  referred_by: "",
  additional_notes: "",
};

type FieldDefinition = {
  key: FieldKey;
  label: string;
  type?: "text" | "email" | "tel" | "date" | "time" | "textarea";
  placeholder?: string;
};

type SectionDefinition = {
  title: string;
  description?: string;
  fields: FieldDefinition[];
};

const SECTIONS: SectionDefinition[] = [
  {
    title: "Client Information",
    fields: [
      { key: "name", label: "Name" },
      { key: "client_ph", label: "Phone", type: "tel" },
      { key: "email", label: "Email", type: "email" },
      { key: "marital_status", label: "Marital Status" },
      { key: "ssn", label: "SSN" },
      { key: "address", label: "Address" },
    ],
  },
  {
    title: "Insurance Information",
    fields: [
      { key: "health_insurance", label: "Health Insurance" },
      { key: "insurance_member_id", label: "Insurance Member ID" },
    ],
  },
  {
    title: "Employment Information",
    fields: [
      { key: "employer", label: "Employer" },
      { key: "position_title", label: "Position / Title" },
      { key: "hours_per_week", label: "Hours Per Week" },
      { key: "missed_days_of_work", label: "Missed Days of Work" },
    ],
  },
  {
    title: "Accident Information",
    fields: [
      { key: "date_of_loss", label: "Date of Loss", type: "date" },
      { key: "date_of_birth", label: "Date of Birth", type: "date" },
      { key: "ambulance", label: "Ambulance" },
      { key: "injuries", label: "Injuries", type: "textarea" },
      { key: "vehicle_drivable", label: "Vehicle Drivable" },
      { key: "vehicle_location", label: "Vehicle Location" },
      { key: "passengers", label: "Passengers", type: "textarea" },
    ],
  },
  {
    title: "Medical Information",
    fields: [
      { key: "medical_provider", label: "Medical Provider" },
      { key: "treatment", label: "Treatment", type: "textarea" },
      {
        key: "willing_to_receive_treatment",
        label: "Willing to Receive Treatment",
      },
    ],
  },
  {
    title: "Emergency Contact",
    fields: [
      { key: "emergency_contact_name", label: "Contact Name" },
      {
        key: "emergency_contact_relationship",
        label: "Relationship",
      },
      {
        key: "emergency_contact_phone",
        label: "Contact Phone",
        type: "tel",
      },
    ],
  },
  {
    title: "Appointment Information",
    fields: [
      { key: "appointment_date", label: "Appointment Date", type: "date" },
      { key: "appointment_time", label: "Appointment Time", type: "time" },
      { key: "uber_required", label: "Uber Required" },
    ],
  },
  {
    title: "Referral and Additional Notes",
    fields: [
      { key: "referred_by", label: "Referred By" },
      {
        key: "additional_notes",
        label: "Additional Notes",
        type: "textarea",
      },
    ],
  },
];

function normalizeIntake(data: CaseIntake): CaseIntakePayload {
  return Object.fromEntries(
    Object.keys(EMPTY_INTAKE).map((key) => [
      key,
      data[key as FieldKey] ?? "",
    ]),
  ) as CaseIntakePayload;
}

export default function IntakeForm({
  caseId,
  caseNumber,
  pdfName,
}: {
  caseId: string;
  caseNumber: string;
  pdfName?: string | null;
}) {
  const queryClient = useQueryClient();

  const [form, setForm] = useState<CaseIntakePayload>({
    ...EMPTY_INTAKE,
  });

  const [hasLoaded, setHasLoaded] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  const organizationsQuery = useQuery({
    queryKey: ["organizations-for-intake"],
    queryFn: async () => (await api.get<{ id: string; type: "CLINICA" | "FIRMA"; nombre: string }[]>("/organizations")).data,
  });

  const intakeQuery = useQuery({
    queryKey: ["case-intake", caseId],
    queryFn: () => caseService.getIntake(caseId),
    staleTime: 0,
  });

  useEffect(() => {
    if (intakeQuery.data) {
      setForm(normalizeIntake(intakeQuery.data));
      setHasLoaded(true);
    }
  }, [intakeQuery.data]);

  const saveMutation = useMutation({
    mutationFn: (payload: CaseIntakePayload) =>
      caseService.saveIntake(caseId, payload),

    onSuccess: async (data) => {
      setForm(normalizeIntake(data));

      await queryClient.invalidateQueries({
        queryKey: ["case-intake", caseId],
      });

      setSaveMessage("Intake information saved successfully.");

      window.setTimeout(() => {
        setSaveMessage(null);
      }, 3000);
    },
  });


  const handleCopyIntake = async () => {
    const organizationList = organizationsQuery.data ?? [];
    const clinicName = organizationList.find(
      (organization) => organization.id === form.clinic_id,
    )?.nombre;
    const lawFirmName = organizationList.find(
      (organization) => organization.id === form.law_firm_id,
    )?.nombre;

    const lines: string[] = [
      `PDF: ${pdfName?.trim() || "Not selected"}`,
      `CASE: ${caseNumber}`,
      "CLIENT INTAKE",
      "",
    ];

    // Keep Referral Organizations at the top of the copied intake text.
    const referrals = [
      { label: "Clinic", value: clinicName ?? "" },
      { label: "Law Firm", value: lawFirmName ?? "" },
    ].filter((field) => field.value.trim().length > 0);

    if (referrals.length > 0) {
      lines.push("REFERRAL ORGANIZATIONS");
      for (const field of referrals) {
        lines.push(`${field.label}: ${field.value}`);
      }
      lines.push("");
    }

    const appendSection = (section: SectionDefinition) => {
      const filledFields = section.fields
        .map((field) => ({
          label: field.label,
          value: String(form[field.key] ?? "").trim(),
        }))
        .filter((field) => field.value.length > 0);

      if (filledFields.length > 0) {
        lines.push(section.title);
        for (const field of filledFields) {
          lines.push(field.label + ": " + field.value);
        }
        lines.push("");
      }
    };

    // Appointment Information must immediately follow Referral Organizations.
    const appointmentSection = SECTIONS.find(
      (section) => section.title === "Appointment Information",
    );
    if (appointmentSection) {
      appendSection(appointmentSection);
    }

    for (const section of SECTIONS) {
      if (section.title !== "Appointment Information") {
        appendSection(section);
      }
    }

    const textToCopy = lines.join("\n").trim();

    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setCopyError(null);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError("Clipboard access was blocked by your browser.");
      setCopied(false);
    }
  };

  const updateField = (key: FieldKey, value: string) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));

    setSaveMessage(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const payload: CaseIntakePayload = {
      ...form,
      date_of_loss: form.date_of_loss || null,
      date_of_birth: form.date_of_birth || null,
      appointment_date: form.appointment_date || null,
      clinic_id: form.clinic_id || null,
      law_firm_id: form.law_firm_id || null,
    };

    saveMutation.mutate(payload);
  };

  if (intakeQuery.isError) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <div className="flex items-center gap-2 text-sm text-[var(--mc-action)]">
          <AlertCircle size={18} />
          Could not load Intake information.
        </div>
      </div>
    );
  }

  if (intakeQuery.isLoading || !hasLoaded) {
    return (
      <div className="flex h-full items-center justify-center gap-2 text-sm text-[var(--mc-muted)]">
        <Loader2 size={18} className="animate-spin" />
        Loading Intake...
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex h-full min-h-0 flex-col bg-[var(--mc-panel-2)]"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-[var(--mc-line)] bg-[var(--mc-panel)] px-3 py-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--mc-text)]">
            Client Intake
          </h3>
          <p className="text-xs text-[var(--mc-muted)]">
            Complete the available client information.
          </p>
        </div>

        <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleCopyIntake}
          disabled={organizationsQuery.isLoading}
          title="Copy all filled Intake information"
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--mc-line)] px-3 py-2 text-xs font-semibold text-[var(--mc-text)] transition hover:bg-[var(--mc-panel-2)] disabled:cursor-wait disabled:opacity-60"
        >
          {copied ? <Check size={14} /> : <ClipboardCopy size={14} />}
          {copied ? "Copied" : "Copy"}
        </button>
        <button
          type="submit"
          disabled={saveMutation.isPending}
          className="inline-flex items-center gap-1.5 rounded-md bg-[var(--mc-action)] px-3 py-2 text-xs font-semibold text-[var(--mc-action-ink)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saveMutation.isPending ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Save size={14} />
          )}
          Save
        </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {copyError && (
          <div className="flex items-center gap-2 rounded-md border border-[var(--mc-action)]/30 bg-[var(--mc-action)]/10 px-3 py-2 text-xs text-[var(--mc-action)]">
            <AlertCircle size={15} />
            {copyError}
          </div>
        )}

        {organizationsQuery.isError && (
          <div className="flex items-center gap-2 rounded-md border border-[var(--mc-action)]/30 bg-[var(--mc-action)]/10 px-3 py-2 text-xs text-[var(--mc-action)]">
            <AlertCircle size={15} />
            Could not load clinics and law firms. Please refresh the Intake panel.
          </div>
        )}

        {saveMessage && (
          <div className="flex items-center gap-2 rounded-md border border-[var(--mc-accent)]/30 bg-[var(--mc-accent)]/10 px-3 py-2 text-xs text-[var(--mc-accent)]">
            <CheckCircle2 size={15} />
            {saveMessage}
          </div>
        )}

        {saveMutation.isError && (
          <div className="flex items-center gap-2 rounded-md border border-[var(--mc-action)]/30 bg-[var(--mc-action)]/10 px-3 py-2 text-xs text-[var(--mc-action)]">
            <AlertCircle size={15} />
            Could not save Intake information. Please try again.
          </div>
        )}

        {SECTIONS.map((section) => (
          <section
            key={section.title}
            className="rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel)] p-3"
          >
            <h4 className="mb-3 border-b border-[var(--mc-line)] pb-2 text-xs font-bold uppercase tracking-wide text-[var(--mc-muted)]">
              {section.title}
            </h4>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {section.fields.map((field) => (
                <label
                  key={field.key}
                  className={
                    field.type === "textarea"
                      ? "sm:col-span-2"
                      : "min-w-0"
                  }
                >
                  <span className="mb-1 block text-xs font-medium text-[var(--mc-muted)]">
                    {field.label}
                  </span>

                  {field.type === "textarea" ? (
                    <textarea
                      value={String(form[field.key] ?? "")}
                      onChange={(event) =>
                        updateField(field.key, event.target.value)
                      }
                      rows={3}
                      placeholder={field.placeholder ?? ""}
                      className="w-full resize-y rounded-md border border-[var(--mc-line)] px-2.5 py-2 text-sm text-[var(--mc-text)] outline-none transition placeholder:text-[var(--mc-muted)] focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/30"
                    />
                  ) : (
                    <input
                      type={field.type ?? "text"}
                      value={String(form[field.key] ?? "")}
                      onChange={(event) =>
                        updateField(field.key, event.target.value)
                      }
                      placeholder={field.placeholder ?? ""}
                      className="w-full rounded-md border border-[var(--mc-line)] px-2.5 py-2 text-sm text-[var(--mc-text)] outline-none transition placeholder:text-[var(--mc-muted)] focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/30"
                    />
                  )}
                </label>
              ))}
            </div>
          </section>
        ))}

        <section className="rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel)] p-3">
          <h4 className="mb-3 border-b border-[var(--mc-line)] pb-2 text-xs font-bold uppercase tracking-wide text-[var(--mc-muted)]">Referral Organizations</h4>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {([['clinic_id', 'Clinic', 'CLINICA'], ['law_firm_id', 'Law Firm', 'FIRMA']] as const).map(([key, label, type]) => (
              <label key={key} className="min-w-0"><span className="mb-1 block text-xs font-medium text-[var(--mc-muted)]">{label}</span><select value={form[key] ?? ""} onChange={(event) => updateField(key, event.target.value || "")} className="w-full rounded-md border border-[var(--mc-line)] px-2.5 py-2 text-sm text-[var(--mc-text)]"><option value="">No {label.toLowerCase()} selected</option>{(organizationsQuery.data ?? []).filter((organization) => organization.type === type).map((organization) => <option key={organization.id} value={organization.id}>{organization.nombre}</option>)}</select></label>
            ))}
          </div>
        </section>
      </div>

      <div className="flex shrink-0 items-center justify-between border-t border-[var(--mc-line)] bg-[var(--mc-panel)] px-3 py-2">
        <span className="text-[11px] text-[var(--mc-muted)]">
          All fields are optional.
        </span>

        <button
          type="submit"
          disabled={saveMutation.isPending}
          className="inline-flex items-center gap-1.5 rounded-md bg-[var(--mc-action)] px-4 py-2 text-xs font-semibold text-[var(--mc-action-ink)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saveMutation.isPending ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Save size={14} />
          )}
          Save Intake
        </button>
      </div>
    </form>
  );
}
