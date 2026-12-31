import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  Outlet,
} from "react-router-dom";

import { useAuth } from "../features/auth/hooks/useAuth";

import LoginPage from "../features/auth/components/LoginPage";
import DashboardPage from "../features/dashboard/DashboardPage";

import AppLayout from "../components/layout/AppLayout";
import RequireRole from "./RequireRole";

import CasesPage from "../features/cases/pages/CasesPage";
import DocumentSearchPage from "../features/cases/pages/DocumentSearchPage";
import ChatPage from "../features/chat/pages/ChatPage";
import SellerChatPage from "../features/chat/pages/SellerChatPage";
import SellerChatsInboxPage from "../features/chat/pages/SellerChatsInboxPage";

import ForgotPasswordPage from "../features/auth/pages/ForgotPasswordPage";
import ResetPasswordPage from "../features/auth/pages/ResetPasswordPage";
import ChangeTemporaryPasswordPage from "../features/auth/pages/ChangeTemporaryPasswordPage";

import UsersPage from "../features/users/pages/UsersPage";
import ReportsPage from "../features/reports/pages/ReportsPage";
import ReferralReportsPage from "../features/reports/pages/ReferralReportsPage";
import OrganizationsPage from "../features/organizations/OrganizationsPage";
import LocationsPage from "../features/locations/LocationsPage";
import UserActivityPage from "../features/user-activity/pages/UserActivityPage";


function RequireAuth() {
  const {
    isAuthenticated,
    isLoading,
    mustChangePassword,
  } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-slate-500">
          Verifying session...
        </p>
      </div>
    );
  }

  if (mustChangePassword) {
    return (
      <Navigate
        to="/change-temporary-password"
        replace
      />
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}


function RequirePasswordChange() {
  const {
    mustChangePassword,
    isLoading,
  } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-slate-500">
          Verifying session...
        </p>
      </div>
    );
  }

  if (!mustChangePassword) {
    return <Navigate to="/login" replace />;
  }

  return <ChangeTemporaryPasswordPage />;
}


export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/forgot-password"
          element={<ForgotPasswordPage />}
        />

        <Route
          path="/reset-password"
          element={<ResetPasswordPage />}
        />

        <Route
          path="/change-temporary-password"
          element={<RequirePasswordChange />}
        />

        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route index element={<DashboardPage />} />

            <Route path="cases" element={<CasesPage />} />
            <Route path="chat" element={<ChatPage />} />
            <Route path="my-chat" element={<RequireRole allowedRoles={["SALES"]} />}>
              <Route index element={<SellerChatPage />} />
            </Route>
            <Route element={<RequireRole allowedRoles={["MANAGER", "ADMIN"]} />}>
              <Route path="seller-chats" element={<SellerChatsInboxPage />} />
            </Route>
            <Route
              element={<RequireRole allowedRoles={["ADMIN"]} />}
            >
              <Route path="organizations" element={<OrganizationsPage />} />
              <Route path="locations" element={<LocationsPage />} />
            </Route>

            {/* MANAGER and ADMIN */}
            <Route element={<RequireRole allowedRoles={["MANAGER", "ADMIN"]} />}>
              <Route path="document-search" element={<DocumentSearchPage />} />
              <Route path="reports/referrals" element={<ReferralReportsPage />} />
            </Route>

            {/* General case reports are available to every authenticated role. */}
            <Route path="reports" element={<ReportsPage />} />

            {/* ADMIN only */}
            <Route
              element={
                <RequireRole allowedRoles={["ADMIN"]} />
              }
            >
              <Route
                path="users"
                element={<UsersPage />}
              />
              <Route path="user-activity" element={<UserActivityPage />} />
            </Route>
          </Route>
        </Route>

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}