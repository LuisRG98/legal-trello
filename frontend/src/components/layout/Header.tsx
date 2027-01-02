import {
  Menu,
  X,
  LogOut,
  UserRound,
  BriefcaseBusiness,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import type { RefObject } from "react";

import { useAuth } from "../../features/auth/hooks/useAuth";
import type { UserRole } from "../../features/auth/types/auth.types";

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Administrator",
  MANAGER: "Intake",
  SALES: "Sales",
};

interface HeaderProps {
  onMenuClick: () => void;
  isMenuOpen: boolean;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
}

// Workspace masthead: brand, account identity and sign-out. The compact
// navigation toggle lives here on phones; the horizontal navigation band is
// rendered by AppLayout below this masthead.
export default function Header({
  onMenuClick,
  isMenuOpen,
  menuButtonRef,
}: HeaderProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  if (!user) {
    return null;
  }

  return (
    <div className="ws-masthead">
      <div className="ws-masthead-left">
        <button
          type="button"
          ref={menuButtonRef}
          onClick={onMenuClick}
          aria-expanded={isMenuOpen}
          aria-controls="ws-compact-menu"
          aria-label={isMenuOpen ? "Close navigation" : "Open navigation"}
          className="ws-menu-button"
        >
          {isMenuOpen ? (
            <X size={20} aria-hidden="true" />
          ) : (
            <Menu size={20} aria-hidden="true" />
          )}
        </button>

        <div className="ws-brand">
          <span className="ws-brand-mark" aria-hidden="true">
            <BriefcaseBusiness size={18} />
          </span>

          <span className="ws-brand-text">
            <span className="ws-brand-title">Case Management Platform</span>
          </span>
        </div>
      </div>

      <div className="ws-masthead-right">
        <div className="ws-identity">
          <span className="ws-identity-avatar" aria-hidden="true">
            <UserRound size={18} />
          </span>

          <span className="ws-identity-text">
            <span className="ws-identity-name">{user.full_name}</span>
            <span className="ws-identity-role">{ROLE_LABELS[user.role]}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          title="Sign out"
          aria-label="Sign out"
          className="ws-signout"
        >
          <LogOut size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
