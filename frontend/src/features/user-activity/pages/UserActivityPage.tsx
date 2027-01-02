import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, Clock3, RefreshCw, Search, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import userActivityService, {
  type PresenceStatus,
  type UserPresence,
} from "../services/userActivityService";

const STATUS_LABELS: Record<PresenceStatus, string> = {
  ONLINE: "Online",
  AWAY: "Away",
  ABSENT: "Absent",
  OFFLINE: "Offline",
};

const STATUS_STYLES: Record<PresenceStatus, string> = {
  ONLINE: "bg-emerald-500/10 text-emerald-300",
  AWAY: "bg-amber-500/10 text-amber-300",
  ABSENT: "bg-red-500/10 text-red-300",
  OFFLINE: "bg-slate-500/10 text-slate-300",
};

function localDateValue(): string {
  // The API stores daily summaries by UTC date.
  return new Date().toISOString().slice(0, 10);
}

function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

function formatLastActivity(value: string | null): string {
  if (!value) return "No activity recorded";

  const elapsedSeconds = Math.max(
    0,
    Math.floor((Date.now() - new Date(value).getTime()) / 1000),
  );

  if (elapsedSeconds < 60) return "Just now";
  if (elapsedSeconds < 3600) return `${Math.floor(elapsedSeconds / 60)} min ago`;
  if (elapsedSeconds < 86400) return `${Math.floor(elapsedSeconds / 3600)} hr ago`;
  return new Date(value).toLocaleString();
}

function StatusBadge({ status }: { status: PresenceStatus }) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {STATUS_LABELS[status]}
    </span>
  );
}

function SummaryCard({
  label,
  count,
  tone,
  icon: Icon,
}: {
  label: string;
  count: number;
  tone: string;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)] p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-[var(--mc-muted)]">{label}</span>
        <Icon size={17} className={tone} aria-hidden="true" />
      </div>
      <p className={`mt-2 text-2xl font-semibold tabular-nums ${tone}`}>{count}</p>
    </div>
  );
}

function UserRow({ user }: { user: UserPresence }) {
  return (
    <tr className="border-t border-[var(--mc-line)] hover:bg-[var(--mc-panel-2)]">
      <td className="px-4 py-3">
        <p className="font-medium text-[var(--mc-text)]">{user.full_name}</p>
        <p className="mt-0.5 text-xs text-[var(--mc-muted)]">{user.email}</p>
      </td>
      <td className="px-4 py-3 text-sm text-[var(--mc-text)]">{user.role === "MANAGER" ? "Intake" : user.role === "ADMIN" ? "Administrator" : "Sales"}</td>
      <td className="px-4 py-3"><StatusBadge status={user.status} /></td>
      <td className="whitespace-nowrap px-4 py-3 text-sm text-[var(--mc-muted)]">
        {formatLastActivity(user.last_activity_at)}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-sm tabular-nums text-[var(--mc-text)]">
        {formatDuration(user.online_seconds)}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-sm tabular-nums text-amber-300">
        {formatDuration(user.away_seconds)}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-sm tabular-nums text-red-300">
        {formatDuration(user.absent_seconds)}
      </td>
      <td className="px-4 py-3 text-center text-sm tabular-nums text-[var(--mc-text)]">
        {user.sessions_count}
      </td>
    </tr>
  );
}

export default function UserActivityPage() {
  const [activityDate, setActivityDate] = useState(localDateValue);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const activityQuery = useQuery({
    queryKey: ["user-activity", activityDate],
    queryFn: () => userActivityService.getOverview(activityDate),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  const users = activityQuery.data?.users ?? [];
  const filteredUsers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !normalizedSearch ||
        user.full_name.toLowerCase().includes(normalizedSearch) ||
        user.email.toLowerCase().includes(normalizedSearch) ||
        user.nickname.toLowerCase().includes(normalizedSearch);
      const matchesRole = roleFilter === "ALL" || user.role === roleFilter;
      const matchesStatus = statusFilter === "ALL" || user.status === statusFilter;
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const overview = activityQuery.data;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Activity size={21} className="text-[var(--mc-accent)]" />
            <h1 className="text-xl font-semibold text-[var(--mc-text)]">User Activity</h1>
          </div>
          <p className="mt-1 text-sm text-[var(--mc-muted)]">
            Live presence and daily activity time for every user. Online: under 10 min idle; Away: 10–30 min; Absent: over 30 min; Offline: no heartbeat for 2 min.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--mc-muted)]">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Refreshes every 30 seconds
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <SummaryCard label="Online" count={overview?.online_count ?? 0} tone="text-emerald-300" icon={Activity} />
        <SummaryCard label="Away" count={overview?.away_count ?? 0} tone="text-amber-300" icon={Clock3} />
        <SummaryCard label="Absent" count={overview?.absent_count ?? 0} tone="text-red-300" icon={Users} />
        <SummaryCard label="Offline" count={overview?.offline_count ?? 0} tone="text-slate-300" icon={Users} />
      </div>

      <div className="rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--mc-line)] p-4">
          <div>
            <h2 className="font-semibold text-[var(--mc-text)]">Daily activity</h2>
            <p className="mt-1 text-xs text-[var(--mc-muted)]">
              Online, Away and Absent durations are accumulated from presence heartbeats.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={activityDate}
              onChange={(event) => setActivityDate(event.target.value)}
              className="rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-3 py-2 text-sm text-[var(--mc-text)]"
              aria-label="Activity date"
            />
            <button
              type="button"
              onClick={() => activityQuery.refetch()}
              disabled={activityQuery.isFetching}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--mc-line)] px-3 py-2 text-sm text-[var(--mc-text)] hover:bg-[var(--mc-panel-2)] disabled:opacity-50"
            >
              <RefreshCw size={15} className={activityQuery.isFetching ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        <div className="grid gap-2 border-b border-[var(--mc-line)] p-4 md:grid-cols-[minmax(220px,1fr)_170px_170px]">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--mc-muted)]" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search users..."
              className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] py-2 pl-9 pr-3 text-sm text-[var(--mc-text)] outline-none focus:border-[var(--mc-accent)]"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            className="rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-3 py-2 text-sm text-[var(--mc-text)]"
            aria-label="Filter by role"
          >
            <option value="ALL">All roles</option>
            <option value="ADMIN">Admin</option>
            <option value="MANAGER">Intake</option>
            <option value="SALES">Sales</option>
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-3 py-2 text-sm text-[var(--mc-text)]"
            aria-label="Filter by presence"
          >
            <option value="ALL">All statuses</option>
            <option value="ONLINE">Online</option>
            <option value="AWAY">Away</option>
            <option value="ABSENT">Absent</option>
            <option value="OFFLINE">Offline</option>
          </select>
        </div>

        {activityQuery.isLoading ? (
          <div className="p-10 text-center text-sm text-[var(--mc-muted)]">Loading user activity...</div>
        ) : activityQuery.isError ? (
          <div className="p-10 text-center">
            <p className="text-sm text-red-300">Unable to load user activity.</p>
            <button type="button" onClick={() => activityQuery.refetch()} className="mt-3 text-sm font-semibold text-[var(--mc-accent)]">
              Try again
            </button>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--mc-muted)]">No users match the selected filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="bg-[var(--mc-panel-2)] text-xs uppercase tracking-wide text-[var(--mc-muted)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Presence</th>
                  <th className="px-4 py-3 font-semibold">Last interaction</th>
                  <th className="px-4 py-3 font-semibold">Online</th>
                  <th className="px-4 py-3 font-semibold">Away</th>
                  <th className="px-4 py-3 font-semibold">Absent</th>
                  <th className="px-4 py-3 text-center font-semibold">Sessions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => <UserRow key={user.user_id} user={user} />)}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-[var(--mc-line)] px-4 py-3 text-xs text-[var(--mc-muted)]">
          Showing {filteredUsers.length} of {users.length} users · Date: {activityDate} (UTC)
        </div>
      </div>
    </section>
  );
}
