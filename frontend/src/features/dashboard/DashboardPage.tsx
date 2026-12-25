import type { LucideIcon } from "lucide-react";

import {
  FolderKanban,
  Users,
  ChartNoAxesCombined,
  ArrowRight,
} from "lucide-react";

import { Link } from "react-router-dom";
import { useAuth } from "../auth/hooks/useAuth";

import "./dashboard-workspace.css";

export default function DashboardPage() {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  const firstName = user.full_name.split(" ")[0];

  return (
    <section className="dash mc-fade-in">
      {/* Page heading */}
      <header className="dash-heading">
        <p className="dash-eyebrow">Overview</p>

        <h1 className="dash-title">Welcome back, {firstName}!</h1>

        <p className="dash-subtitle">
          Here is your workspace for managing cases and daily activities.
        </p>
      </header>

      <div className="dash-layout">
        {/* Dominant case work entry */}
        <section
          className="dash-launch"
          aria-labelledby="dash-launch-title"
        >
          <p className="dash-launch-eyebrow">
            CASE MANAGEMENT PLATFORM
          </p>

          <h2 id="dash-launch-title" className="dash-launch-title">
            Manage your work in one place.
          </h2>

          <p className="dash-launch-text">
            Access your cases, follow their progress and collaborate
            with your team.
          </p>

          <Link to="/cases" className="dash-launch-cta">
            Go to cases
            <ArrowRight size={20} aria-hidden="true" />
          </Link>
        </section>

        <div className="dash-side">
          {/* Stacked authorized actions */}
          <nav aria-label="Workspace actions" className="dash-actions">
            <h2 className="dash-side-title">Your workspace</h2>

            <p className="dash-side-note">
              Available sections based on your account permissions.
            </p>

            <ul className="dash-action-list">
              <WorkspaceAction
                title="Case management"
                description="Access and track your cases."
                icon={FolderKanban}
                href="/cases"
              />

              {user.role === "ADMIN" && (
                <>
                  <WorkspaceAction
                    title="User management"
                    description="Manage users and platform permissions."
                    icon={Users}
                    href="/users"
                  />

                  <WorkspaceAction
                    title="Reports"
                    description="Review platform activity and performance."
                    icon={ChartNoAxesCombined}
                    href="/reports"
                  />
                </>
              )}
            </ul>
          </nav>

          {/* Compact account facts */}
          <section
            className="dash-account"
            aria-labelledby="dash-account-title"
          >
            <h2 id="dash-account-title" className="dash-side-title">
              Account information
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
        </div>
      </div>
    </section>
  );
}

interface WorkspaceActionProps {
  title: string;
  description: string;
  icon: LucideIcon;
  href: string;
}

function WorkspaceAction({
  title,
  description,
  icon: Icon,
  href,
}: WorkspaceActionProps) {
  return (
    <li>
      <Link to={href} className="dash-action">
        <span className="dash-action-icon" aria-hidden="true">
          <Icon size={20} />
        </span>

        <span className="dash-action-body">
          <span className="dash-action-title">{title}</span>
          <span className="dash-action-desc">{description}</span>
        </span>

        <ArrowRight
          size={16}
          aria-hidden="true"
          className="dash-action-arrow"
        />
      </Link>
    </li>
  );
}
