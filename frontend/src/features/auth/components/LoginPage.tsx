import { Navigate } from "react-router-dom";
import { BriefcaseBusiness } from "lucide-react";

import LoginForm from "./LoginForm";
import AuthWorkspace from "./AuthWorkspace";
import { useAuth } from "../hooks/useAuth";

const workspacePoints = [
  "All your cases in one place",
  "Direct communication with your team",
  "Secure access with your account",
] as const;

export default function LoginPage() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <AuthWorkspace
        icon={BriefcaseBusiness}
        brand="H&H Management Partners LLC"
        logoSrc="/hh-logo.svg"
        eyebrow="Access"
        title="Sign in to your account to continue"
        actionLabel="Loading sign-in"
      >
        <div className="space-y-4" aria-hidden="true">
          <div className="mc-skeleton h-12 w-full" />
          <div className="mc-skeleton h-12 w-full" />
          <div className="mc-skeleton h-12 w-full" />
          <div className="mc-skeleton h-12 w-full" />
        </div>
      </AuthWorkspace>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <AuthWorkspace
      icon={BriefcaseBusiness}
      brand="H&H Management Partners LLC"
      logoSrc="/hh-logo.svg"
      eyebrow="Access"
      title="Sign in to your account to continue"
      points={workspacePoints}
      actionLabel="Sign in"
    >
      <LoginForm />
    </AuthWorkspace>
  );
}
