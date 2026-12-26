import type { LucideIcon } from "lucide-react";

import {
  FolderKanban,
  Users,
  ChartNoAxesCombined,
  MessageCircle,
  FileSearch,
  Building2,
  ArrowUpRight,
} from "lucide-react";

import { Link } from "react-router-dom";
import { useAuth } from "../auth/hooks/useAuth";
import type { UserRole } from "../auth/types/auth.types";

import "./dashboard-workspace.css";

/*
 * Compact operational launch surface (T6, second structural pass).
 * No marketing hero: the greeting, the primary Cases entry and the other
 * authorized destinations all sit above the fold on a 390 px phone. Role
 * gates mirror the shell navigation (same destinations, no new routes).
 */

interface Destination {
  label: string;
  description: string;
  icon: LucideIcon;
  href: string;
  roles: UserRole[];
}

const destinations: Destination[] = [
  {
    label: "Chat",
    description: "Coordinate with your team.",
    icon: MessageCircle,
    href: "/chat",
    roles: ["SALES", "MANAGER", "ADMIN"],
  },
  {
    label: "Document Search",
    description: "Find case documents.",
    icon: FileSearch,
    href: "/document-search",
    roles: ["MANAGER", "ADMIN"],
  },
  {
    label: "Reports",
    description: "Review platform activity and performance.",
    icon: ChartNoAxesCombined,
    href: "/reports",
    roles: ["MANAGER", "ADMIN"],
  },
  {
    label: "Clinics and Law Firms",
    description: "Organization directory.",
    icon: Building2,
    href: "/organizations",
    roles: ["ADMIN"],
  },
  {
    label: "Users",
    description: "Manage users and platform permissions.",
    icon: Users,
    href: "/users",
    roles: ["ADMIN"],
  },
];

export default function DashboardPage() {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  const firstName = user.full_name.split(" ")[0];

  const availableDestinations = destinations.filter((destination) =>
    destination.roles.includes(user.role),
  );

  return (
    <section className="dash mc-fade-in">
      {/* Compact context line: welcome without a second masthead */}
      <header className="dash-top">
        <h1 className="dash-greet">Welcome back, {firstName}</h1>
        <p className="dash-context">
          Your workspace for managing cases and daily activities.
        </p>
      </header>

      {/* Primary entry and authorized destinations, inside the first screen */}
      <nav
        aria-label="Workspace destinations"
        className="dash-destinations"
      >
        <h2 className="dash-group-label">Work</h2>

        {/* Single coral action bar: the dominant affordance is an action,
            not a hero panel. */}
        <Link to="/cases" className="dash-primary">
          <span className="dash-primary-icon" aria-hidden="true">
            <FolderKanban size={20} />
          </span>

          <span className="dash-primary-body">
            <span className="dash-primary-title">Cases</span>
            <span className="dash-primary-desc">
              Access and track your cases.
            </span>
          </span>

          <ArrowUpRight size={18} aria-hidden="true" className="dash-primary-arrow" />
        </Link>

        {availableDestinations.length > 0 && (
          <ul className="dash-dest-grid">
            {availableDestinations.map((destination) => (
              <DestinationTile
                key={destination.href}
                destination={destination}
              />
            ))}
          </ul>
        )}
      </nav>

      {/* Compact account facts in a divider group, not a card stack */}
      <section
        className="dash-account"
        aria-labelledby="dash-account-title"
      >
        <h2 id="dash-account-title" className="dash-group-label">
          Account
        </h2>

        <dl className="dash-account-list">
          <div className="dash-account-row">
            <dt>Full name</dt>
            <dd>{user.full_name}</dd>
          </div>

          <div className="dash-account-row">
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>

          <div className="dash-account-row">
            <dt>Role</dt>
            <dd>{user.role}</dd>
          </div>
        </dl>
      </section>
    </section>
  );
}

interface DestinationTileProps {
  destination: Destination;
}

function DestinationTile({ destination }: DestinationTileProps) {
  const Icon = destination.icon;

  return (
    <li>
      <Link to={destination.href} className="dash-tile">
        <span className="dash-tile-icon" aria-hidden="true">
          <Icon size={18} />
        </span>

        <span className="dash-tile-title">{destination.label}</span>
        <span className="dash-tile-desc">{destination.description}</span>
      </Link>
    </li>
  );
}
