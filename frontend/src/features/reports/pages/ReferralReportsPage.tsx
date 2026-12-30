import { useState } from "react";

import { useQuery } from "@tanstack/react-query";

import { Download, Filter, FolderCheck } from "lucide-react";

import api from "../../../lib/api";

import { reportService } from "../services/reportService";

import "./reports-workspace.css";

export default function ReferralReportsPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [clinics, setClinics] = useState<string[]>([]);
  const [firms, setFirms] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [filters, setFilters] = useState<{
    start_date: string;
    end_date: string;
    clinic_id?: string[];
    law_firm_id?: string[];
  } | null>(null);

  const organizations = useQuery({
    queryKey: ["referral-report-organizations"],
    queryFn: async () =>
      (
        await api.get<
          { id: string; type: "CLINICA" | "FIRMA"; nombre: string }[]
        >("/organizations")
      ).data,
  });

  const report = useQuery({
    queryKey: ["referral-report", filters],
    queryFn: () => reportService.getReferralReport(filters!),
    enabled: Boolean(filters),
  });

  const clinicOptions =
    organizations.data?.filter((o) => o.type === "CLINICA") ?? [];
  const firmOptions =
    organizations.data?.filter((o) => o.type === "FIRMA") ?? [];

  const toggle = (
    list: string[],
    set: (v: string[]) => void,
    id: string,
  ) =>
    set(
      list.includes(id)
        ? list.filter((x) => x !== id)
        : [...list, id],
    );

  const clear = () => {
    setClinics([]);
    setFirms([]);
    setFilters(null);
  };

  const clinicNames =
    organizations.data
      ?.filter((o) => clinics.includes(o.id))
      .map((o) => o.nombre) ?? [];
  const firmNames =
    organizations.data
      ?.filter((o) => firms.includes(o.id))
      .map((o) => o.nombre) ?? [];

  return (
    <section className="rep">
      {/* Masthead */}
      <header className="rep-heading">
        <div className="rep-heading-text">
          <p className="rep-eyebrow">
            <FolderCheck size={17} aria-hidden="true" />
            Referrals
          </p>

          <h1 className="rep-title">
            Referral Reports
          </h1>

          <p className="rep-subtitle">
            See which clients visited selected clinics and law firms.
          </p>
        </div>
        <div className="rep-actions">
          <button
            type="button"
            onClick={() => {
              if (filters) void reportService.exportReferralReport(filters);
            }}
            disabled={!report.data || report.isFetching}
            className="rep-btn rep-btn--primary"
          >
            <Download size={16} aria-hidden="true" />
            Export referrals to Excel
          </button>
        </div>
      </header>

      {/* Setup console: report filters, collapsible */}
      <section
        className="rep-console rep-console--collapsible"
        aria-label="Report filters"
      >
        <button
          type="button"
          onClick={() => setFiltersOpen(!filtersOpen)}
          aria-expanded={filtersOpen}
          className="rep-collapse"
        >
          <span className="rep-console-head">
            <Filter size={18} aria-hidden="true" />

            <span className="rep-console-title">
              Report filters
            </span>
          </span>

          <span className="rep-collapse-hint">
            {filtersOpen ? "Hide filters" : "Show filters"}
          </span>
        </button>

        {filtersOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setFilters({
                start_date: startDate,
                end_date: endDate,
                clinic_id: clinics.length ? clinics : undefined,
                law_firm_id: firms.length ? firms : undefined,
              });
            }}
            className="rep-form rep-console-form mc-fade-in"
          >
            <div className="rep-grid">
              <div className="rep-field">
                <label htmlFor="referral-start-date" className="rep-label">
                  Start date
                </label>

                <input
                  id="referral-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="rep-control"
                />
              </div>

              <div className="rep-field">
                <label htmlFor="referral-end-date" className="rep-label">
                  End date
                </label>

                <input
                  id="referral-end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="rep-control"
                />
              </div>
            </div>

            <div className="rep-org-grid">
              <fieldset className="rep-org-group">
                <legend className="rep-org-legend">
                  Clinics
                </legend>

                <button
                  type="button"
                  onClick={() =>
                    setClinics(
                      clinics.length === clinicOptions.length
                        ? []
                        : clinicOptions.map((o) => o.id),
                    )
                  }
                  className="rep-linklike"
                >
                  {clinics.length ? "Clear all" : "Select all"}
                </button>

                {clinicOptions.map((o) => (
                  <label
                    key={o.id}
                    className="rep-org-option"
                  >
                    <input
                      type="checkbox"
                      checked={clinics.includes(o.id)}
                      onChange={() => toggle(clinics, setClinics, o.id)}
                    />
                    {o.nombre}
                  </label>
                ))}
              </fieldset>

              <fieldset className="rep-org-group">
                <legend className="rep-org-legend">
                  Law firms
                </legend>

                <button
                  type="button"
                  onClick={() =>
                    setFirms(
                      firms.length === firmOptions.length
                        ? []
                        : firmOptions.map((o) => o.id),
                    )
                  }
                  className="rep-linklike"
                >
                  {firms.length ? "Clear all" : "Select all"}
                </button>

                {firmOptions.map((o) => (
                  <label
                    key={o.id}
                    className="rep-org-option"
                  >
                    <input
                      type="checkbox"
                      checked={firms.includes(o.id)}
                      onChange={() => toggle(firms, setFirms, o.id)}
                    />
                    {o.nombre}
                  </label>
                ))}
              </fieldset>
            </div>

            <div className="rep-form-actions">
              <button
                type="submit"
                className="rep-btn rep-btn--primary"
              >
                Generate report
              </button>

              <button
                type="button"
                onClick={clear}
                className="rep-btn"
              >
                Clear filters
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Active filters */}
      {(clinicNames.length > 0 || firmNames.length > 0) && (
        <div className="rep-activefilters">
          <span className="rep-activefilters-label">
            Active filters:
          </span>

          {[...clinicNames, ...firmNames].map((name) => (
            <span key={name} className="rep-activechip">
              {name}
            </span>
          ))}
        </div>
      )}

      {/* Report output */}
      <section className="rep-output">
        <h2 className="rep-output-label">
          Report output
        </h2>

        {filters && report.isLoading && (
          <section
            className="rep-loading"
            role="status"
            aria-label="Generating report"
          >
            <p className="sr-only">Generating report...</p>

            <div className="mc-skeleton mb-3 h-5 w-48 rounded-full" />

            <div className="space-y-2">
              {[0, 1, 2, 3, 4, 5].map((row) => (
                <div
                  key={row}
                  className="mc-skeleton h-8 rounded-md"
                />
              ))}
            </div>
          </section>
        )}

        {report.data && (
          <section className="rep-card mc-fade-in">
            <p className="rep-results-summary">
              {report.data.total} referrals found
            </p>

            {report.data.items.length === 0 ? (
              <div className="rep-results-empty">
                No referrals match the selected filters.
              </div>
            ) : (
              <div className="rep-tablewrap">
                <table className="rep-table">
                  <thead>
                    <tr>
                      {["Case", "Client", "Clinic", "Law firm", "Date"].map(
                        (h) => (
                          <th key={h}>{h}</th>
                        ),
                      )}
                    </tr>
                  </thead>

                  <tbody>
                    {report.data.items.map((r) => (
                      <tr key={r.case_id}>
                        <td>{r.case_number}</td>

                        <td>{r.client_name || "—"}</td>

                        <td>{r.clinic_name || "—"}</td>

                        <td>{r.law_firm_name || "—"}</td>

                        <td>{r.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </section>
    </section>
  );
}
