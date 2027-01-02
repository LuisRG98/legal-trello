import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

import { useQuery } from "@tanstack/react-query";
import api from "../../../lib/api";
import { useAuth } from "../../auth/hooks/useAuth";
import axios from "axios";

import {
  BarChart3,
  CalendarDays,
  Download,
  FileText,
  Filter,
  RefreshCw,
} from "lucide-react";

import { userService } from "../../users/services/userService";
import type { Assignee } from "../../users/types/user.types";

import { reportService } from "../services/reportService";

import type {
  CasesReportFilters,
  CasesReportResponse,
  ReportLocation,
} from "../types/report.types";

import "./reports-workspace.css";

const PAGE_SIZE = 50;

function getLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getDefaultStartDate(): string {
  const date = new Date();
  date.setDate(date.getDate() - 29);
  return getLocalDateString(date);
}

function getDefaultEndDate(): string {
  return getLocalDateString(new Date());
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;

    if (typeof detail === "string") {
      return detail;
    }

    if (Array.isArray(detail)) {
      return detail
        .map((item: { msg?: string }) => item.msg ?? "")
        .filter(Boolean)
        .join(", ");
    }
  }

  return "An unexpected error occurred while loading the report.";
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

/**
 * Compact summary metric.
 * Displays numbers without large cards.
 */
function ReportMetric({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rep-metric">
      <span className="rep-metric-label">
        {label}
      </span>

      <span className="rep-metric-value">
        {value.toLocaleString()}
      </span>
    </div>
  );
}

/**
 * Compact distribution.
 * Items are displayed horizontally instead of using
 * one full-width row for every status or location.
 */
function DistributionSection({
  title,
  items,
}: {
  title: string;
  items: CasesReportResponse["statuses"];
}) {
  return (
    <section className="rep-dist">
      <h3 className="rep-dist-title">
        {title}
      </h3>

      {items.length === 0 ? (
        <span className="rep-dist-empty">
          No data available.
        </span>
      ) : (
        <div className="rep-dist-items">
          {items.map((item) => (
            <div
              key={item.key}
              className="rep-dist-item"
            >
              <span className="rep-dist-label rep-cell-muted">
                {item.label}
              </span>

              <span className="rep-dist-value rep-cell-strong">
                {item.total.toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function ReportsPage() {
  const { user } = useAuth();
  const locationsQuery = useQuery({ queryKey: ["active-locations"], queryFn: async () => (await api.get<{ id: string; name: string }[]>("/locations")).data, staleTime: 60_000 });
  const locationNames = (locationsQuery.data ?? []).map((item) => item.name);
  const [startDate, setStartDate] = useState(
    getDefaultStartDate(),
  );

  const [endDate, setEndDate] = useState(
    getDefaultEndDate(),
  );

  const [selectedLocations, setSelectedLocations] = useState<
    ReportLocation[]
  >([]);

  const [agentId, setAgentId] = useState("");
  const [unassignedOnly, setUnassignedOnly] = useState(false);

  const [appliedFilters, setAppliedFilters] =
    useState<CasesReportFilters | null>(null);

  const [formError, setFormError] = useState("");
  const [printReport, setPrintReport] = useState<CasesReportResponse | null>(null);
  // Load active users available for individual reports.
  const agentsQuery = useQuery({
    queryKey: ["report-agents"],
    queryFn: () => userService.getReportAgents(),
    enabled: Boolean(user) && user?.role !== "SALES",
    staleTime: 60_000,
    retry: 1,
  });

  // Load report using the applied filters.
  const reportQuery = useQuery({
    queryKey: ["cases-report", appliedFilters],
    queryFn: () =>
      reportService.getCasesReport(appliedFilters!),
    enabled: appliedFilters !== null,
    staleTime: 30_000,
    retry: 1,
  });

  const report = printReport ?? reportQuery.data;

  const isAgentReport = Boolean(appliedFilters?.agent_id);

  const isUnassignedReport = Boolean(
    appliedFilters?.unassigned_only,
  );

  const selectedAgent = useMemo(() => {
    return (
      agentsQuery.data?.find(
        (agent: Assignee) => agent.id === agentId,
      ) ?? null
    );
  }, [agentsQuery.data, agentId]);

  const handleLocationChange = (
    location: ReportLocation,
    checked: boolean,
  ) => {
    setSelectedLocations((current) => {
      if (checked) {
        return current.includes(location)
          ? current
          : [...current, location];
      }

      return current.filter((item) => item !== location);
    });
  };

  const handleSelectAllLocations = () => {
    setSelectedLocations((current) =>
      current.length === locationNames.length ? [] : [...locationNames],
    );
  };

  const handleAgentChange = (value: string) => {
    setAgentId(value);
    setUnassignedOnly(false);
  };

  const handleUnassignedChange = (checked: boolean) => {
    setUnassignedOnly(checked);

    if (checked) {
      setAgentId("");
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    if (!startDate || !endDate) {
      setFormError("Please select both dates.");
      return;
    }

    if (startDate > endDate) {
      setFormError(
        "The start date cannot be after the end date.",
      );
      return;
    }

    setAppliedFilters({
      start_date: startDate,
      end_date: endDate,
      locations: [...selectedLocations],
      agent_id: unassignedOnly
        ? undefined
        : agentId || undefined,
      unassigned_only: unassignedOnly,
      page: 1,
      page_size: PAGE_SIZE,
    });
  };

  const handlePageChange = (page: number) => {
    if (!appliedFilters) {
      return;
    }

    setAppliedFilters({
      ...appliedFilters,
      page,
    });
  };

  const handlePrint = async () => {
    if (!appliedFilters || !report) return;

    try {
      // Fetch every result page before opening the browser print dialog.
      // The screen remains paginated; only the print snapshot contains all rows.
      const completeReport = await reportService.getAllCasesReport(appliedFilters);
      setPrintReport(completeReport);
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  };

  useEffect(() => {
    if (!printReport) return;

    window.print();
    setPrintReport(null);
  }, [printReport]);

  const reportTitle = user?.role === "SALES"
    ? "My Cases Report"
    : isUnassignedReport
      ? "Unassigned Cases Report"
      : isAgentReport
        ? `Agent Report - ${
            report?.agent_name ?? selectedAgent?.full_name ?? ""
          }`
        : "General Cases Report";

  const assignedToAgents =
    report?.agents
      .filter(
        (item) =>
          item.key !== "ALL_SALES" &&
          item.key !== "UNASSIGNED",
      )
      .reduce((sum, item) => sum + item.total, 0) ?? 0;

  return (
    <section className="rep">
      {/* Masthead */}
      <header className="rep-heading print:hidden">
        <div className="rep-heading-text">
          <p className="rep-eyebrow">
            <BarChart3 size={17} aria-hidden="true" />
            Analytics
          </p>

          <h1 className="rep-title">
            Reports
          </h1>

          <p className="rep-subtitle">
            Analyze uploaded cases and their current status.
          </p>
        </div>

        <div className="rep-actions">
          <button
            type="button"
            onClick={() => reportQuery.refetch()}
            disabled={!appliedFilters || reportQuery.isFetching}
            className="rep-btn"
          >
            <RefreshCw
              size={16}
              className={
                reportQuery.isFetching ? "rep-spin" : ""
              }
              aria-hidden="true"
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={handlePrint}
            disabled={!report || reportQuery.isFetching || Boolean(printReport)}
            className="rep-btn rep-btn--primary"
          >
            <Download size={16} aria-hidden="true" />
            Print / PDF
          </button>

          <button
            type="button"
            onClick={() => {
              if (appliedFilters) void reportService.exportCasesReport(appliedFilters);
            }}
            disabled={!report || reportQuery.isFetching}
            className="rep-btn"
          >
            <Download size={16} aria-hidden="true" />
            Export cases to Excel
          </button>
        </div>
      </header>

      {/* Setup console: report filters, visually distinct from output */}
      <section
        className="rep-console print:hidden"
        aria-labelledby="report-filters-title"
      >
        <div className="rep-console-head">
          <Filter size={18} aria-hidden="true" />

          <h2
            id="report-filters-title"
            className="rep-console-title"
          >
            Report filters
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="rep-form">
          <div className="rep-grid">
            {/* Start date */}
            <div className="rep-field">
              <label
                htmlFor="report-start-date"
                className="rep-label"
              >
                Start date
              </label>

              <div className="rep-control-wrap">
                <CalendarDays
                  size={16}
                  aria-hidden="true"
                />

                <input
                  id="report-start-date"
                  type="date"
                  value={startDate}
                  max={endDate}
                  onChange={(event) =>
                    setStartDate(event.target.value)
                  }
                  required
                  className="rep-control rep-control--icon"
                />
              </div>
            </div>

            {/* End date */}
            <div className="rep-field">
              <label
                htmlFor="report-end-date"
                className="rep-label"
              >
                End date
              </label>

              <div className="rep-control-wrap">
                <CalendarDays
                  size={16}
                  aria-hidden="true"
                />

                <input
                  id="report-end-date"
                  type="date"
                  value={endDate}
                  min={startDate}
                  onChange={(event) =>
                    setEndDate(event.target.value)
                  }
                  required
                  className="rep-control rep-control--icon"
                />
              </div>
            </div>

            {/* Only Intake staff and admins can select another agent. */}
            {user?.role !== "SALES" && (
              <div className="rep-field">
                <label htmlFor="report-agent" className="rep-label">
                  Report type / Agent
                </label>
                <select
                  id="report-agent"
                  value={agentId}
                  onChange={(event) => handleAgentChange(event.target.value)}
                  disabled={agentsQuery.isLoading || unassignedOnly}
                  className="rep-control"
                >
                  <option value="">General report (all agents)</option>
                  {agentsQuery.data?.map((agent: Assignee) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.full_name} ({agent.role})
                    </option>
                  ))}
                </select>
                {agentsQuery.isLoading && (
                  <p role="status" className="rep-field-status">
                    <span className="sr-only">Loading users...</span>
                    <span aria-hidden="true" className="mc-skeleton block h-3 w-28" />
                  </p>
                )}
                {agentsQuery.isError && (
                  <p className="rep-field-status rep-field-status--error">
                    Unable to load agents. Please refresh the page.
                  </p>
                )}
              </div>
            )}

            {/* Generate report */}
            <div className="rep-field rep-field--action">
              <button
                type="submit"
                disabled={
                  reportQuery.isFetching || agentsQuery.isError
                }
                className="rep-btn rep-btn--primary rep-btn--block"
              >
                <BarChart3 size={17} aria-hidden="true" />
                Generate report
              </button>
            </div>
          </div>

          {user?.role !== "SALES" && (
            <div className="rep-checkline">
              <label className="rep-check">
                <input
                  type="checkbox"
                  checked={unassignedOnly}
                  onChange={(event) => handleUnassignedChange(event.target.checked)}
                  className="h-4 w-4 rounded border-[var(--mc-line)] focus:ring-[var(--mc-accent)]"
                />
                Show only unassigned cases
              </label>
              <span className="rep-check-hint">
                Excludes cases assigned to an agent and cases visible to ALL SALES.
              </span>
            </div>
          )}

          {/* Locations */}
          <div className="rep-locations">
            <div className="rep-locations-head">
              <p className="rep-locations-label">
                Locations
              </p>

              <button
                type="button"
                onClick={handleSelectAllLocations}
                className="rep-linklike"
              >
                {selectedLocations.length === locationNames.length
                  ? "Clear selection (all locations)"
                  : "Select all locations"}
              </button>
            </div>

            <div className="rep-chiprow">
              {locationNames.map((location) => (
                <label
                  key={location}
                  className="rep-chip"
                >
                  <input
                    type="checkbox"
                    checked={selectedLocations.includes(location)}
                    onChange={(event) =>
                      handleLocationChange(
                        location,
                        event.target.checked,
                      )
                    }
                    className="h-3.5 w-3.5 rounded border-[var(--mc-line)]"
                  />

                  {location}
                </label>
              ))}

              {selectedLocations.length === 0 && (
                <span className="rep-chipnote">
                  No location filter: all locations are included.
                </span>
              )}
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="rep-alert"
            >
              {formError}
            </div>
          )}
        </form>
      </section>

      {/* Report output */}
      <section className="rep-output">
        <h2 className="rep-output-label print:hidden">
          Report output
        </h2>

        {/* Loading */}
        {reportQuery.isFetching && (
          <div
            role="status"
            aria-label="Generating report"
            className="rep-loading space-y-3 p-6 print:hidden"
          >
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[0, 1, 2, 3].map((index) => (
                <div
                  key={index}
                  className="mc-skeleton h-10 rounded-lg"
                />
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="mc-skeleton h-16 rounded-lg" />

              <div className="mc-skeleton h-16 rounded-lg" />
            </div>

            <div className="space-y-2">
              {[0, 1, 2, 3, 4].map((index) => (
                <div
                  key={index}
                  className="mc-skeleton h-8 rounded-md"
                />
              ))}
            </div>

            <p className="sr-only">Generating report...</p>
          </div>
        )}

        {/* Error */}
        {reportQuery.isError && (
          <div
            role="alert"
            className="rep-state rep-state-error print:hidden"
          >
            <p className="rep-state-title rep-state-error-title">
              Unable to generate report
            </p>

            <p className="rep-state-text">
              {getErrorMessage(reportQuery.error)}
            </p>
          </div>
        )}

        {/* Initial state */}
        {!report &&
          !reportQuery.isFetching &&
          !reportQuery.isError && (
            <div className="rep-state">
              <FileText
                size={32}
                aria-hidden="true"
              />

              <h3 className="rep-state-title">
                No report generated
              </h3>

              <p className="rep-state-text">
                Select your filters and click Generate report.
              </p>
            </div>
          )}

        {/* Report */}
        {report && (
          <div id="printable-report" className="mc-fade-in space-y-3">
            {/* Print header */}
            <div className="mb-3 hidden border-b border-slate-400 pb-3 print:block">
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-lg font-bold uppercase tracking-wide text-slate-900">
                    Case Management System
                  </h1>

                  <p className="mt-1 text-xs text-slate-600">
                    Cases Management & Performance Report
                  </p>
                </div>

                <div className="text-right text-xs text-slate-500">
                  <p className="font-semibold text-slate-800">
                    Official Report
                  </p>

                  <p>
                    Generated: {new Date().toLocaleString("en-US")}
                  </p>
                </div>
              </div>
            </div>

            {/* Report title and period */}
            <div className="rep-report-head">
              <div>
                <h2 className="rep-report-title">
                  {reportTitle}
                </h2>

                <p className="rep-report-meta">
                  {formatDate(report.start_date)} –{" "}
                  {formatDate(report.end_date)}
                </p>

                <p className="rep-report-meta">
                  Locations:{" "}
                  {report.selected_locations.length > 0
                    ? report.selected_locations.join(", ")
                    : "All"}
                </p>

                {isUnassignedReport && (
                  <p className="rep-report-flag">
                    Filter: Unassigned cases only
                  </p>
                )}
              </div>

              <p className="rep-report-caption">
                Current case status and assignment
              </p>
            </div>

            {/* Compact summary numbers */}
            <div className="rep-metrics grid">
              <ReportMetric
                label="Total cases"
                value={report.total_cases}
              />

              <ReportMetric
                label="Assigned to agents"
                value={assignedToAgents}
              />

              <ReportMetric
                label="ALL SALES"
                value={report.all_sales_total}
              />

              <ReportMetric
                label="Unassigned"
                value={report.unassigned_total}
              />
            </div>

            {/* Compact horizontal distributions */}
            <div className="rep-dist-grid grid">
              <DistributionSection
                title="Cases by status"
                items={report.statuses}
              />

              <DistributionSection
                title="Cases by location"
                items={report.locations}
              />
            </div>

            {/* Case details */}
            <div className="rep-card">
              <div className="rep-card-head">
                <div>
                  <h3 className="rep-card-title">
                    Case details
                  </h3>

                  <p className="rep-card-count">
                    {report.total_cases.toLocaleString()} cases found
                  </p>
                </div>

                <p className="rep-card-page">
                  Page {report.page} of{" "}
                  {Math.max(report.total_pages, 1)}
                </p>
              </div>

              {report.cases.length === 0 ? (
                <div className="p-6 text-center text-sm text-[var(--mc-muted)]">
                  No cases match the selected filters.
                </div>
              ) : (
                <div className="rep-tablewrap overflow-x-auto">
                  <table className="rep-table">
                    <thead>
                      <tr>
                        <th>
                          Case
                        </th>

                        <th>
                          Upload date
                        </th>

                        <th>
                          Current status
                        </th>

                        <th>
                          Location
                        </th>

                        <th>
                          Assigned to
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {report.cases.map((item) => (
                        <tr
                          key={item.id}
                        >
                          <td className="rep-cell-strong">
                            {item.case_number}
                          </td>

                          <td className="rep-cell-muted">
                            {formatDate(item.created_at)}
                          </td>

                          <td>
                            <span className="rep-pill rep-pill--status">
                              {item.status_name}
                            </span>
                          </td>

                          <td className="rep-cell-muted">
                            {item.location || "No location"}
                          </td>

                          <td className="rep-cell-name">
                            {item.assignment_type === "ALL_SALES"
                              ? "ALL SALES"
                              : item.assigned_to_name || "Unassigned"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              <div className="rep-pagination print:hidden">
                <p className="rep-pagination-count">
                  Showing {report.cases.length} cases on this page.
                </p>

                <div className="rep-pager">
                  <button
                    type="button"
                    disabled={
                      report.page <= 1 || reportQuery.isFetching
                    }
                    onClick={() =>
                      handlePageChange(report.page - 1)
                    }
                    className="rep-page-btn"
                  >
                    Previous
                  </button>

                  <span className="rep-page-info">
                    {report.page} /{" "}
                    {Math.max(report.total_pages, 1)}
                  </span>

                  <button
                    type="button"
                    disabled={
                      report.page >= report.total_pages ||
                      reportQuery.isFetching
                    }
                    onClick={() =>
                      handlePageChange(report.page + 1)
                    }
                    className="rep-page-btn"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>

            <p className="rep-footnote">
              Report generated from cases uploaded during the selected
              period. Status, location and assignment represent their
              current values, not historical values.
            </p>
          </div>
        )}
      </section>
    </section>
  );
}
