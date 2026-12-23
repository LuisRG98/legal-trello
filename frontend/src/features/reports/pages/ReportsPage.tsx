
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
  Users,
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

function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string;
  value: number;
  description: string;
  icon: typeof FileText;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <p className="mt-2 text-2xl font-bold text-slate-900">
            {value.toLocaleString()}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {description}
          </p>
        </div>

        <div className="rounded-lg bg-blue-50 p-3 text-blue-700">
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function DistributionSection({
  title,
  items,
}: {
  title: string;
  items: CasesReportResponse["statuses"];
}) {
  const maxValue = Math.max(
    ...items.map((item) => item.total),
    1,
  );

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="font-semibold text-slate-900">
        {title}
      </h3>

      {items.length === 0 ? (
        <p className="mt-4 text-sm text-slate-400">
          No data available.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          {items.map((item) => (
            <div key={item.key}>
              <div className="mb-1 flex items-center justify-between gap-3">
                <span className="truncate text-sm text-slate-600">
                  {item.label}
                </span>

                <span className="text-sm font-semibold tabular-nums text-slate-900">
                  {item.total.toLocaleString()}
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-blue-600"
                  style={{
                    width: `${(item.total / maxValue) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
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
      <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
        ALL SALES
      </span>
    );
  }

  if (type === "UNASSIGNED") {
    return (
      <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
        Unassigned
      </span>
    );
  }

  return (
    <span className="text-sm text-slate-700">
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

  // Load all active users that can be selected for individual reports.
  const agentsQuery = useQuery({
    queryKey: ["report-agents"],
    queryFn: () => userService.getReportAgents(),
    staleTime: 60_000,
    retry: 1,
  });

  // Generate or refresh the report using the applied filters.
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

  const assignedToAgents = report?.agents
    .filter(
      (item) =>
        item.key !== "ALL_SALES" &&
        item.key !== "UNASSIGNED",
    )
    .reduce((sum, item) => sum + item.total, 0) ?? 0;

  return (
    <section className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center print:hidden">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-blue-600">
            <BarChart3 size={17} />
            Analytics
          </div>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Reports
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Analyze uploaded cases and their current status.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => reportQuery.refetch()}
            disabled={!appliedFilters || reportQuery.isFetching}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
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
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={16} />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print:hidden">
        <div className="mb-4 flex items-center gap-2">
          <Filter size={18} className="text-slate-500" />

          <h2 className="font-semibold text-slate-900">
            Report filters
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {/* Start date */}
            <div>
              <label
                htmlFor="report-start-date"
                className="mb-1.5 block text-xs font-semibold text-slate-600"
              >
                Start date
              </label>

              <div className="relative">
                <CalendarDays
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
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
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            {/* End date */}
            <div>
              <label
                htmlFor="report-end-date"
                className="mb-1.5 block text-xs font-semibold text-slate-600"
              >
                End date
              </label>

              <div className="relative">
                <CalendarDays
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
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
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            {/* Agent selector */}
            <div>
              <label
                htmlFor="report-agent"
                className="mb-1.5 block text-xs font-semibold text-slate-600"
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
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 disabled:opacity-50"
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
                <p className="mt-1 text-xs text-slate-400">
                  Loading users...
                </p>
              )}

              {agentsQuery.isError && (
                <p className="mt-1 text-xs text-red-600">
                  Unable to load agents. Please refresh the page.
                </p>
              )}
            </div>

            {/* Generate */}
            <div className="flex items-end">
              <button
                type="submit"
                disabled={
                  reportQuery.isFetching || agentsQuery.isError
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <BarChart3 size={17} />
                Generate report
              </button>
            </div>
          </div>

          {/* Unassigned filter */}
          <div className="border-t border-slate-100 pt-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={unassignedOnly}
                onChange={(event) =>
                  handleUnassignedChange(event.target.checked)
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />

              Show only unassigned cases
            </label>

            <p className="mt-1 pl-6 text-xs text-slate-400">
              Excludes cases assigned to an agent and cases visible
              to ALL SALES.
            </p>
          </div>

          {/* Locations */}
          <div className="border-t border-slate-100 pt-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-600">
                Locations
              </p>

              <button
                type="button"
                onClick={handleSelectAllLocations}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                {selectedLocations.length === LOCATIONS.length
                  ? "Clear selection (all locations)"
                  : "Select all locations"}
              </button>
            </div>

            <div className="flex flex-wrap gap-3">
              {LOCATIONS.map((location) => (
                <label
                  key={location}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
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
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />

                  {location}
                </label>
              ))}

              {selectedLocations.length === 0 && (
                <span className="self-center text-xs text-slate-400">
                  No location filter: all locations are included.
                </span>
              )}
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {formError}
            </div>
          )}
        </form>
      </div>

      {/* Loading */}
      {reportQuery.isFetching && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center print:hidden">
          <RefreshCw
            size={24}
            className="mx-auto animate-spin text-blue-600"
          />

          <p className="mt-3 text-sm text-slate-500">
            Generating report...
          </p>
        </div>
      )}

      {/* Error */}
      {reportQuery.isError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 print:hidden"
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
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <FileText
              size={36}
              className="mx-auto text-slate-300"
            />

            <h2 className="mt-3 font-semibold text-slate-800">
              No report generated
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Select your filters and click Generate report.
            </p>
          </div>
        )}

      {/* Report content */}
      {report && (
        <div id="printable-report" className="space-y-5">
          {/* Print-only document header */}
          <div className="hidden print:block mb-6 border-b-2 border-slate-800 pb-4">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-bold uppercase tracking-wide text-slate-900">
                  Case Management System
                </h1>

                <p className="mt-1 text-sm text-slate-600">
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
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {reportTitle}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {formatDate(report.start_date)} –{" "}
                {formatDate(report.end_date)}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                {report.selected_locations.length > 0
                  ? `Locations: ${report.selected_locations.join(", ")}`
                  : "Locations: All"}
              </p>

              {isUnassignedReport && (
                <p className="mt-1 text-xs font-semibold text-amber-700">
                  Filter: Unassigned cases only
                </p>
              )}
            </div>

            <div className="text-xs text-slate-400">
              Current case status and assignment
            </div>
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              title="Total cases"
              value={report.total_cases}
              description="Cases uploaded in this period"
              icon={FileText}
            />

            <SummaryCard
              title="Assigned to agents"
              value={assignedToAgents}
              description="Currently assigned cases"
              icon={Users}
            />

            <SummaryCard
              title="ALL SALES"
              value={report.all_sales_total}
              description="Visible to every sales agent"
              icon={Users}
            />

            <SummaryCard
              title="Unassigned"
              value={report.unassigned_total}
              description="Only management can access"
              icon={Filter}
            />
          </div>

          {/* Distributions */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <DistributionSection
              title="Cases by status"
              items={report.statuses}
            />

            <DistributionSection
              title="Cases by location"
              items={report.locations}
            />

            <DistributionSection
              title={
                isAgentReport
                  ? "Agent assignment"
                  : "Cases by agent"
              }
              items={report.agents}
            />
          </div>

          {/* Detailed table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-2 border-b border-slate-200 p-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-semibold text-slate-900">
                  Case details
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  {report.total_cases.toLocaleString()} cases found
                </p>
              </div>

              <p className="text-xs text-slate-400">
                Page {report.page} of{" "}
                {Math.max(report.total_pages, 1)}
              </p>
            </div>

            {report.cases.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No cases match the selected filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="whitespace-nowrap px-4 py-3 font-semibold">
                        Case
                      </th>

                      <th className="whitespace-nowrap px-4 py-3 font-semibold">
                        Upload date
                      </th>

                      <th className="whitespace-nowrap px-4 py-3 font-semibold">
                        Current status
                      </th>

                      <th className="whitespace-nowrap px-4 py-3 font-semibold">
                        Location
                      </th>

                      <th className="whitespace-nowrap px-4 py-3 font-semibold">
                        Current assignment
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {report.cases.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/70"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-blue-700">
                          {item.case_number}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                          {formatDate(item.created_at)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                            {item.status_name}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                          {item.location || "No location"}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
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
            <div className="flex flex-col justify-between gap-3 border-t border-slate-200 p-4 sm:flex-row sm:items-center print:hidden">
              <p className="text-xs text-slate-500">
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
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="px-2 text-xs font-medium text-slate-600">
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
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-400">
            Report generated from cases uploaded during the selected
            period. Status, location and assignment represent their
            current values, not historical values.
          </p>
        </div>
      )}
    </section>
  );
}
