
import { useMemo, useState } from "react";
import type { FormEvent } from "react";

import { useQuery } from "@tanstack/react-query";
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

const LOCATIONS: ReportLocation[] = [
  "Indianapolis",
  "Oklahoma",
  "Santa Fe",
];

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
    <div className="flex min-w-0 items-center justify-between gap-3 border-b border-[var(--mc-line)] px-3 py-2 sm:border-b-0 sm:border-r last:border-r-0">
      <span className="truncate text-xs font-medium text-[var(--mc-muted)] print:text-[#374151]">
        {label}
      </span>

      <span className="shrink-0 text-lg font-bold tabular-nums text-[var(--mc-text)] print:text-[#111827]">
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
    <section className="min-w-0 rounded-md border border-[var(--mc-line)] bg-[var(--mc-panel)] px-3 py-2">
      <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[var(--mc-muted)]">
        {title}
      </h3>

      {items.length === 0 ? (
        <span className="text-xs text-[var(--mc-muted)] print:text-[#374151]">
          No data available.
        </span>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {items.map((item) => (
            <div
              key={item.key}
              className="inline-flex items-center gap-1.5"
            >
              <span className="text-xs text-[var(--mc-muted)] print:text-[#374151]">
                {item.label}
              </span>

              <span className="text-xs font-bold tabular-nums text-[var(--mc-text)] print:text-[#111827]">
                {item.total.toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function AssignmentLabel({
  type,
  name,
}: {
  type: string;
  name: string | null;
}) {
  if (type === "ALL_SALES") {
    return (
      <span className="inline-flex rounded bg-indigo-400/15 px-2 py-0.5 text-xs font-semibold text-indigo-300 print:bg-indigo-50 print:text-indigo-700">
        ALL SALES
      </span>
    );
  }

  if (type === "UNASSIGNED") {
    return (
      <span className="inline-flex rounded bg-amber-400/15 px-2 py-0.5 text-xs font-semibold text-amber-300 print:bg-amber-50 print:text-amber-700">
        Unassigned
      </span>
    );
  }

  return (
    <span className="text-xs text-[var(--mc-text)] print:text-[#374151]">
      {name || "Unknown agent"}
    </span>
  );
}

export default function ReportsPage() {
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
  // Load active users available for individual reports.
  const agentsQuery = useQuery({
    queryKey: ["report-agents"],
    queryFn: () => userService.getReportAgents(),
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

  const report = reportQuery.data;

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
      current.length === LOCATIONS.length ? [] : [...LOCATIONS],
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

  const handlePrint = () => {
    window.print();
  };

  const reportTitle = isUnassignedReport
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
    <section className="space-y-4">
      {/* Page header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center print:hidden">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-[var(--mc-accent)]">
            <BarChart3 size={17} />
            Analytics
          </div>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--mc-text)]">
            Reports
          </h1>

          <p className="mt-1 text-sm text-[var(--mc-muted)]">
            Analyze uploaded cases and their current status.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => reportQuery.refetch()}
            disabled={!appliedFilters || reportQuery.isFetching}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel)] px-3 py-2 text-sm font-medium text-[var(--mc-text)] hover:bg-[var(--mc-panel-2)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={
                reportQuery.isFetching ? "animate-spin" : ""
              }
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={handlePrint}
            disabled={!report}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--mc-action)] px-3 py-2 text-sm font-semibold text-[var(--mc-action-ink)] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={16} />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)] p-4 shadow-sm print:hidden">
        <div className="mb-3 flex items-center gap-2">
          <Filter size={18} className="text-[var(--mc-muted)]" />

          <h2 className="text-sm font-semibold text-[var(--mc-text)]">
            Report filters
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {/* Start date */}
            <div>
              <label
                htmlFor="report-start-date"
                className="mb-1 block text-xs font-semibold text-[var(--mc-muted)]"
              >
                Start date
              </label>

              <div className="relative">
                <CalendarDays
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--mc-muted)]"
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
                  className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] py-2 pl-9 pr-3 text-sm text-[var(--mc-text)] outline-none focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/20"
                />
              </div>
            </div>

            {/* End date */}
            <div>
              <label
                htmlFor="report-end-date"
                className="mb-1 block text-xs font-semibold text-[var(--mc-muted)]"
              >
                End date
              </label>

              <div className="relative">
                <CalendarDays
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--mc-muted)]"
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
                  className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] py-2 pl-9 pr-3 text-sm text-[var(--mc-text)] outline-none focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/20"
                />
              </div>
            </div>

            {/* Agent selector */}
            <div>
              <label
                htmlFor="report-agent"
                className="mb-1 block text-xs font-semibold text-[var(--mc-muted)]"
              >
                Report type / Agent
              </label>

              <select
                id="report-agent"
                value={agentId}
                onChange={(event) =>
                  handleAgentChange(event.target.value)
                }
                disabled={
                  agentsQuery.isLoading || unassignedOnly
                }
                className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-3 py-2 text-sm text-[var(--mc-text)] outline-none focus:border-[var(--mc-accent)] disabled:opacity-50"
              >
                <option value="">
                  General report (all agents)
                </option>

                {agentsQuery.data?.map((agent: Assignee) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.full_name} ({agent.role})
                  </option>
                ))}
              </select>

              {agentsQuery.isLoading && (
                <p
                  role="status"
                  className="mt-1 text-xs text-[var(--mc-muted)]"
                >
                  <span className="sr-only">Loading users...</span>
                  <span
                    aria-hidden="true"
                    className="mc-skeleton block h-3 w-28"
                  />
                </p>
              )}

              {agentsQuery.isError && (
                <p className="mt-1 text-xs text-red-300">
                  Unable to load agents. Please refresh the page.
                </p>
              )}
            </div>

            {/* Generate report */}
            <div className="flex items-end">
              <button
                type="submit"
                disabled={
                  reportQuery.isFetching || agentsQuery.isError
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--mc-action)] px-4 py-2 text-sm font-semibold text-[var(--mc-action-ink)] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <BarChart3 size={17} />
                Generate report
              </button>
            </div>
          </div>

          {/* Unassigned filter */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--mc-line)] pt-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--mc-text)]">
              <input
                type="checkbox"
                checked={unassignedOnly}
                onChange={(event) =>
                  handleUnassignedChange(event.target.checked)
                }
                className="h-4 w-4 rounded border-[var(--mc-line)] accent-[var(--mc-accent)] focus:ring-[var(--mc-accent)]"
              />

              Show only unassigned cases
            </label>

            <span className="text-xs text-[var(--mc-muted)]">
              Excludes cases assigned to an agent and cases visible
              to ALL SALES.
            </span>
          </div>

          {/* Locations */}
          <div className="border-t border-[var(--mc-line)] pt-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[var(--mc-muted)]">
                Locations
              </p>

              <button
                type="button"
                onClick={handleSelectAllLocations}
                className="text-xs font-semibold text-[var(--mc-accent)] hover:brightness-110"
              >
                {selectedLocations.length === LOCATIONS.length
                  ? "Clear selection (all locations)"
                  : "Select all locations"}
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {LOCATIONS.map((location) => (
                <label
                  key={location}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[var(--mc-line)] px-2.5 py-1.5 text-xs text-[var(--mc-text)] hover:bg-[var(--mc-panel-2)]"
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
                    className="h-3.5 w-3.5 rounded border-[var(--mc-line)] accent-[var(--mc-accent)] focus:ring-[var(--mc-accent)]"
                  />

                  {location}
                </label>
              ))}

              {selectedLocations.length === 0 && (
                <span className="self-center text-xs text-[var(--mc-muted)]">
                  No location filter: all locations are included.
                </span>
              )}
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300"
            >
              {formError}
            </div>
          )}
        </form>
      </div>

      {/* Loading */}
      {reportQuery.isFetching && (
        <div
          role="status"
          aria-label="Generating report"
          className="space-y-3 rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel)] p-6 print:hidden"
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
          className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300 print:hidden"
        >
          <p className="font-semibold">
            Unable to generate report
          </p>

          <p className="mt-1">
            {getErrorMessage(reportQuery.error)}
          </p>
        </div>
      )}

      {/* Initial state */}
      {!report &&
        !reportQuery.isFetching &&
        !reportQuery.isError && (
          <div className="rounded-lg border border-dashed border-[var(--mc-line)] bg-[var(--mc-panel)] p-8 text-center">
            <FileText
              size={32}
              className="mx-auto text-[var(--mc-line)]"
            />

            <h2 className="mt-3 text-sm font-semibold text-[var(--mc-text)]">
              No report generated
            </h2>

            <p className="mt-1 text-xs text-[var(--mc-muted)]">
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
          <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-start">
            <div>
              <h2 className="text-base font-bold text-[var(--mc-text)]">
                {reportTitle}
              </h2>

              <p className="text-xs text-[var(--mc-muted)]">
                {formatDate(report.start_date)} –{" "}
                {formatDate(report.end_date)}
              </p>

              <p className="text-xs text-[var(--mc-muted)]">
                Locations:{" "}
                {report.selected_locations.length > 0
                  ? report.selected_locations.join(", ")
                  : "All"}
              </p>

              {isUnassignedReport && (
                <p className="text-xs font-semibold text-amber-300">
                  Filter: Unassigned cases only
                </p>
              )}
            </div>

            <p className="text-xs text-[var(--mc-muted)]">
              Current case status and assignment
            </p>
          </div>

          {/* Compact summary numbers */}
          <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel)] sm:grid-cols-4">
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
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
          <div className="overflow-hidden rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel)]">
            <div className="flex flex-col justify-between gap-1 border-b border-[var(--mc-line)] px-3 py-2 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-sm font-semibold text-[var(--mc-text)]">
                  Case details
                </h3>

                <p className="text-xs text-[var(--mc-muted)]">
                  {report.total_cases.toLocaleString()} cases found
                </p>
              </div>

              <p className="text-xs text-[var(--mc-muted)]">
                Page {report.page} of{" "}
                {Math.max(report.total_pages, 1)}
              </p>
            </div>

            {report.cases.length === 0 ? (
              <div className="p-6 text-center text-sm text-[var(--mc-muted)]">
                No cases match the selected filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-[var(--mc-panel-2)] text-xs uppercase tracking-wide text-[var(--mc-muted)] print:bg-transparent print:text-[#374151]">
                    <tr>
                      <th className="whitespace-nowrap px-3 py-2 font-semibold">
                        Case
                      </th>

                      <th className="whitespace-nowrap px-3 py-2 font-semibold">
                        Upload date
                      </th>

                      <th className="whitespace-nowrap px-3 py-2 font-semibold">
                        Current status
                      </th>

                      <th className="whitespace-nowrap px-3 py-2 font-semibold">
                        Location
                      </th>

                      <th className="whitespace-nowrap px-3 py-2 font-semibold">
                        Current assignment
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[var(--mc-line)]">
                    {report.cases.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-[var(--mc-panel-2)]"
                      >
                        <td className="whitespace-nowrap px-3 py-2 text-xs font-semibold text-[var(--mc-accent)] print:text-[#111827]">
                          {item.case_number}
                        </td>

                        <td className="whitespace-nowrap px-3 py-2 text-xs text-[var(--mc-muted)] print:text-[#374151]">
                          {formatDate(item.created_at)}
                        </td>

                        <td className="whitespace-nowrap px-3 py-2">
                          <span className="inline-flex rounded bg-[var(--mc-panel-2)] px-2 py-0.5 text-xs font-semibold text-[var(--mc-text)] print:bg-transparent print:text-[#374151]">
                            {item.status_name}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-3 py-2 text-xs text-[var(--mc-muted)] print:text-[#374151]">
                          {item.location || "No location"}
                        </td>

                        <td className="whitespace-nowrap px-3 py-2">
                          <AssignmentLabel
                            type={item.assignment_type}
                            name={item.assigned_to_name}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            <div className="flex flex-col justify-between gap-2 border-t border-[var(--mc-line)] px-3 py-2 sm:flex-row sm:items-center print:hidden">
              <p className="text-xs text-[var(--mc-muted)]">
                Showing {report.cases.length} cases on this page.
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={
                    report.page <= 1 || reportQuery.isFetching
                  }
                  onClick={() =>
                    handlePageChange(report.page - 1)
                  }
                  className="rounded-md border border-[var(--mc-line)] px-3 py-1.5 text-xs font-semibold text-[var(--mc-text)] hover:bg-[var(--mc-panel-2)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="px-1 text-xs font-medium text-[var(--mc-muted)]">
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
                  className="rounded-md border border-[var(--mc-line)] px-3 py-1.5 text-xs font-semibold text-[var(--mc-text)] hover:bg-[var(--mc-panel-2)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>

          <p className="text-xs text-[var(--mc-muted)]">
            Report generated from cases uploaded during the selected
            period. Status, location and assignment represent their
            current values, not historical values.
          </p>
        </div>
      )}
    </section>
  );
}
