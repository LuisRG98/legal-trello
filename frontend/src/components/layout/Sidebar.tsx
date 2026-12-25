import { NavLink } from "react-router-dom";
import { useState } from "react";
import { ChevronDown } from "lucide-react";

import {
  LayoutDashboard,
  FolderKanban,
  MessageCircle,
  Users,
  ChartNoAxesCombined,
  BriefcaseBusiness,
  FileSearch,
  Building2,
  X,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";
import type { UserRole } from "../../features/auth/types/auth.types";

interface SidebarProps {
  role: UserRole;
  isOpen: boolean;
  onClose: () => void;
}

interface NavigationItem {
  label: string;
  path: string;
  icon: LucideIcon;
  allowedRoles: UserRole[];
  children?: { label: string; path: string }[];
}

const navigationItems: NavigationItem[] = [
  {
    label: "Dashboard",
    path: "/",
    icon: LayoutDashboard,
    allowedRoles: ["SALES", "MANAGER", "ADMIN"],
  },
  {
    label: "Cases",
    path: "/cases",
    icon: FolderKanban,
    allowedRoles: ["SALES", "MANAGER", "ADMIN"],
  },
  {
    label: "Document Search",
    path: "/document-search",
    icon: FileSearch,
    allowedRoles: ["MANAGER", "ADMIN"],
  },
  {
    label: "Chat",
    path: "/chat",
    icon: MessageCircle,
    allowedRoles: ["SALES", "MANAGER", "ADMIN"],
  },
  {
    label: "Clinics and Law Firms",
    path: "/organizations",
    icon: Building2,
    allowedRoles: ["ADMIN"],
  },
  {
    label: "Users",
    path: "/users",
    icon: Users,
    allowedRoles: ["ADMIN"],
  },
  {
    label: "Reports",
    path: "/reports",
    icon: ChartNoAxesCombined,
    allowedRoles: ["MANAGER", "ADMIN"],
    children: [
      { label: "Cases by User", path: "/reports" },
      { label: "Clinics and Law Firms", path: "/reports/referrals" },
    ],
  },
];

export default function Sidebar({
  role,
  isOpen,
  onClose,
}: SidebarProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const visibleItems = navigationItems.filter((item) =>
    item.allowedRoles.includes(role)
  );

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[var(--mc-line)] bg-[var(--mc-panel)] text-[var(--mc-text)] transition-transform duration-200 lg:static lg:z-auto lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--mc-line)] px-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-[var(--mc-active)] p-2 text-[var(--mc-accent)]">
              <BriefcaseBusiness size={20} />
            </div>

            <span className="font-semibold tracking-tight">
              Case Management
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-md p-2 text-[var(--mc-muted)] hover:bg-[var(--mc-panel-2)] hover:text-[var(--mc-text)] lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-6">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-[var(--mc-muted)]">
            Workspace
          </p>

          {visibleItems.map((item) => {
            const Icon = item.icon;
            const hasChildren = Boolean(item.children?.length);
            const isExpanded = expanded === item.path;
            return (
              <div key={item.path} onMouseEnter={() => hasChildren && setExpanded(item.path)} onMouseLeave={() => hasChildren && setExpanded(null)}>
                <div className="flex items-center">
                  <NavLink to={item.path} end={item.path === "/"} onClick={onClose} className={({ isActive }) => `flex flex-1 items-center gap-3 rounded-lg border-l-2 px-3 py-2.5 text-sm font-medium transition ${isActive ? "border-[var(--mc-accent)] bg-[var(--mc-active)] text-[var(--mc-accent)]" : "border-transparent text-[var(--mc-muted)] hover:bg-[var(--mc-panel-2)] hover:text-[var(--mc-text)]"}`}>
                    <Icon size={19} />{item.label}
                  </NavLink>
                  {hasChildren && <button type="button" aria-label={`Toggle ${item.label} submenu`} aria-expanded={isExpanded} onClick={() => setExpanded(isExpanded ? null : item.path)} className={`rounded p-2 text-[var(--mc-muted)] transition-transform duration-200 hover:bg-[var(--mc-panel-2)] hover:text-[var(--mc-text)] ${isExpanded ? "rotate-180" : ""}`}><ChevronDown size={16} /></button>}
                </div>
                {hasChildren && <div className={`ml-8 grid overflow-hidden border-l border-[var(--mc-line)] pl-2 transition-all duration-300 ease-out ${isExpanded ? "mt-1 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}><div className="min-h-0 space-y-1">{item.children!.map((child) => <NavLink key={child.path} to={child.path} onClick={onClose} className={({ isActive }) => `block translate-x-0 rounded-md px-3 py-2 text-xs transition-colors duration-200 ${isActive ? "bg-[var(--mc-active)] text-[var(--mc-accent)]" : "text-[var(--mc-muted)] hover:bg-[var(--mc-panel-2)] hover:text-[var(--mc-text)]"}`}>{child.label}</NavLink>)}</div></div>}
              </div>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <p className="text-xs text-[var(--mc-muted)]">
            Case Management Platform
          </p>

          <p className="mt-1 text-xs text-[var(--mc-muted)] opacity-70">
            Internal workspace
          </p>
        </div>
      </aside>
    </>
  );
}