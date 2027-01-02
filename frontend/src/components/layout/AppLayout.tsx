import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../lib/api";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  MessageCircle,
  Users,
  ChartNoAxesCombined,
  FileSearch,
  Building2,
  MapPin,
  Activity,
  ChevronDown,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import Header from "./Header";
import { useAuth } from "../../features/auth/hooks/useAuth";
import type { UserRole } from "../../features/auth/types/auth.types";
import "./workspace-shell.css";

interface NavigationChild {
  label: string;
  path: string;
  end?: boolean;
}

interface NavigationItem {
  label: string;
  path: string;
  icon: LucideIcon;
  allowedRoles: UserRole[];
  end?: boolean;
  children?: NavigationChild[];
  badge?: number;
}

// Same destinations, role gates and product copy as the previous sidebar.
const navigationItems: NavigationItem[] = [
  {
    label: "Dashboard",
    path: "/",
    icon: LayoutDashboard,
    allowedRoles: ["SALES", "MANAGER", "ADMIN"],
    end: true,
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
    label: "General Chat",
    path: "/chat",
    icon: MessageCircle,
    allowedRoles: ["SALES"],
  },
  {
    label: "My Chat",
    path: "/my-chat",
    icon: MessageCircle,
    allowedRoles: ["SALES"],
  },
  {
    label: "Chats",
    path: "/seller-chats",
    icon: MessageCircle,
    allowedRoles: ["MANAGER", "ADMIN"],
    children: [
      { label: "Seller inbox", path: "/seller-chats", end: true },
      { label: "Team chat", path: "/chat", end: true },
    ],
  },
  {
    label: "Clinics and Law Firms",
    path: "/organizations",
    icon: Building2,
    allowedRoles: ["ADMIN"],
  },
  {
    label: "Locations",
    path: "/locations",
    icon: MapPin,
    allowedRoles: ["ADMIN"],
  },
  {
    label: "Users",
    path: "/users",
    icon: Users,
    allowedRoles: ["ADMIN"],
  },
  {
    label: "User Activity",
    path: "/user-activity",
    icon: Activity,
    allowedRoles: ["ADMIN"],
  },
  {
    label: "Reports",
    path: "/reports",
    icon: ChartNoAxesCombined,
    allowedRoles: ["SALES", "MANAGER", "ADMIN"],
    children: [
      { label: "Cases by User", path: "/reports", end: true },
      { label: "Clinics and Law Firms", path: "/reports/referrals", end: true },
    ],
  },
];

type NavVariant = "band" | "compact";

interface NavItemProps {
  item: NavigationItem;
  variant: NavVariant;
  onNavigate: () => void;
}

function PlainNavItem({ item, variant, onNavigate }: NavItemProps) {
  const Icon = item.icon;
  const modifier =
    variant === "compact" ? " ws-nav-link--compact" : "";

  return (
    <NavLink
      to={item.path}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        `ws-nav-link${modifier}${isActive ? " is-active" : ""}`
      }
    >
      <Icon size={18} aria-hidden="true" />
      <span>{item.label}</span>
    </NavLink>
  );
}

function ReportsNavItem({ item, variant, onNavigate }: NavItemProps) {
  const [openBy, setOpenBy] = useState<"hover" | "activation" | null>(null);
  const isOpen = openBy !== null;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const location = useLocation();

  const children = item.children ?? [];
  const isHierarchyActive =
    location.pathname === item.path ||
    location.pathname.startsWith(`${item.path}/`);

  const close = () => {
    setOpenBy(null);
    onNavigate();
  };

  const Icon = item.icon;
  const isBand = variant === "band";
  const itemModifier = isBand ? "" : " ws-nav-item--compact";
  const triggerModifier = isBand ? "" : " ws-nav-trigger--compact";

  return (
    <div
      className={`ws-nav-item${itemModifier}`}
      onMouseEnter={isBand ? () => setOpenBy((current) => current ?? "hover") : undefined}
      onMouseLeave={isBand ? () => setOpenBy((current) => current === "hover" ? null : current) : undefined}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpenBy(null);
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !isOpen) return;
        event.stopPropagation();
        setOpenBy(null);
        triggerRef.current?.focus();
      }}
    >
      <button
        type="button"
        ref={triggerRef}
        onClick={() => setOpenBy((current) => current === "activation" ? null : "activation")}
        aria-expanded={isOpen}
        className={`ws-nav-trigger${triggerModifier}${
          isHierarchyActive ? " is-active" : ""
        }`}
      >
        <Icon size={18} aria-hidden="true" />
        <span>{item.label}</span>
        {typeof item.badge === "number" && item.badge > 0 && (
          <span className="ws-nav-badge" aria-label={`${item.badge} unread messages`}>
            {item.badge > 99 ? "99+" : item.badge}
          </span>
        )}
        <ChevronDown
          size={15}
          aria-hidden="true"
          className={`ws-chevron${isOpen ? " ws-chevron--open" : ""}`}
        />
      </button>

      {isOpen && (
        <div
          className={`mc-fade-in ${isBand ? "ws-nav-panel" : "ws-submenu"}`}
        >
          {children.map((child) => (
            <NavLink
              key={child.path}
              to={child.path}
              end={child.end}
              onClick={close}
              className={({ isActive }) =>
                `ws-nav-sublink${isActive ? " is-active" : ""}`
              }
            >
              {child.label}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

function NavItem({ item, variant, onNavigate }: NavItemProps) {
  if (item.children?.length) {
    return (
      <ReportsNavItem
        item={item}
        variant={variant}
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <PlainNavItem item={item} variant={variant} onNavigate={onNavigate} />
  );
}

export default function AppLayout() {
  const { user } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  // Escape closes the compact menu and returns focus to its toggle.
  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen]);


  // Presence heartbeat runs even when the tab is hidden. It confirms the
  // connection but only refreshes last_activity_at after real user input.
  useEffect(() => {
    if (!user?.id) return;

    let interactionPending = true;
    let disposed = false;

    const sendHeartbeat = async () => {
      const hasInteraction = interactionPending;
      interactionPending = false;

      try {
        await api.post("/presence/heartbeat", {
          has_interaction: hasInteraction,
        });
      } catch {
        if (hasInteraction) interactionPending = true;
      }
    };

    const markInteraction = () => {
      interactionPending = true;
    };

    const interactionEvents: (keyof DocumentEventMap)[] = [
      "pointerdown",
      "keydown",
      "click",
      "input",
      "scroll",
      "touchstart",
    ];

    interactionEvents.forEach((eventName) => {
      document.addEventListener(eventName, markInteraction, true);
    });

    void sendHeartbeat();
    const heartbeatInterval = window.setInterval(() => {
      if (!disposed) void sendHeartbeat();
    }, 60_000);

    return () => {
      disposed = true;
      window.clearInterval(heartbeatInterval);
      interactionEvents.forEach((eventName) => {
        document.removeEventListener(eventName, markInteraction, true);
      });
    };
  }, [user?.id]);

  const canSeeSellerInbox = user?.role === "ADMIN" || user?.role === "MANAGER";
  const sellerInboxQuery = useQuery({
    queryKey: ["seller-chats", "navigation-unread"],
    queryFn: async () => (await api.get<{ unread_count: number }[]>("/seller-chats")).data,
    enabled: canSeeSellerInbox,
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
    retry: 1,
  });

  if (!user) {
    return null;
  }
  const unreadSellerMessages = sellerInboxQuery.data?.reduce(
    (total, conversation) => total + conversation.unread_count,
    0,
  ) ?? 0;

  const visibleItems = navigationItems
    .filter((item) => item.allowedRoles.includes(user.role))
    .map((item) => item.label === "Chats"
      ? { ...item, badge: unreadSellerMessages }
      : item);

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <div className="ws-shell">
      <header className="ws-header">
        <Header
          onMenuClick={() => setIsMenuOpen((open) => !open)}
          isMenuOpen={isMenuOpen}
          menuButtonRef={menuButtonRef}
        />

        {isMenuOpen && (
          <nav
            id="ws-compact-menu"
            aria-label="Workspace"
            className="ws-compact-menu mc-fade-in"
          >
            {visibleItems.map((item) => (
              <NavItem
                key={item.path}
                item={item}
                variant="compact"
                onNavigate={closeMenu}
              />
            ))}

            <p className="ws-compact-footnote">Internal workspace</p>
          </nav>
        )}
      </header>

      <nav aria-label="Workspace" className="ws-nav">
        <div className="ws-nav-list">
          {visibleItems.map((item) => (
            <NavItem
              key={item.path}
              item={item}
              variant="band"
              onNavigate={closeMenu}
            />
          ))}
        </div>
      </nav>

      <main className="ws-main mc-fade-in">
        <div className="ws-main-inner">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
