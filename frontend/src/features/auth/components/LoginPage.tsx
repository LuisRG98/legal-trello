
import { Navigate } from "react-router-dom";
import LoginForm from "./LoginForm";
import { useAuth } from "../hooks/useAuth";

export default function LoginPage() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--mc-bg)]">
        <div className="mc-fade-in w-full max-w-md space-y-4 rounded-2xl border border-[var(--mc-line)] bg-[var(--mc-panel)] p-8">
          <div className="mc-skeleton mx-auto h-14 w-14 rounded-2xl" />
          <div className="mc-skeleton mx-auto h-6 w-44" />
          <div className="mc-skeleton h-12 w-full" />
          <div className="mc-skeleton h-12 w-full" />
          <div className="mc-skeleton h-12 w-full" />
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--mc-bg)] px-4 py-10">
      <LoginForm />
    </main>
  );
}
