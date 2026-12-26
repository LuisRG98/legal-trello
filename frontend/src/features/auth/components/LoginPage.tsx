import { Navigate } from "react-router-dom";
import { BriefcaseBusiness } from "lucide-react";

import LoginForm from "./LoginForm";
import AuthWorkspace from "./AuthWorkspace";
import { useAuth } from "../hooks/useAuth";

const workspacePoints = [
  "Todos tus casos en un mismo lugar",
  "Comunicación directa con tu equipo",
  "Acceso seguro con tu cuenta",
] as const;

export default function LoginPage() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <AuthWorkspace
        icon={BriefcaseBusiness}
        brand="Case Management"
        eyebrow="Acceso"
        title="Ingresa a tu cuenta para continuar"
        actionLabel="Cargando inicio de sesión"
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
      brand="Case Management"
      eyebrow="Acceso"
      title="Ingresa a tu cuenta para continuar"
      points={workspacePoints}
      actionLabel="Inicio de sesión"
    >
      <LoginForm />
    </AuthWorkspace>
  );
}
