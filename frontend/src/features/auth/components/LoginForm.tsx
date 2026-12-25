
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { BriefcaseBusiness, LockKeyhole, Mail } from "lucide-react";

import { useAuth } from "../hooks/useAuth";

const loginSchema = z.object({
  email: z.string().email("Ingresa un correo válido."),
  password: z.string().min(1, "La contraseña es obligatoria."),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginForm() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError("");

    try {
      await login(values);
      navigate("/", { replace: true });
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const detail = error.response?.data?.detail;

        setServerError(
          typeof detail === "string"
            ? detail
            : "No fue posible iniciar sesión."
        );
      } else {
        setServerError("Ocurrió un error inesperado.");
      }
    }
  };

  return (
    <div className="mc-fade-in w-full max-w-md rounded-2xl border border-[var(--mc-line)] bg-[var(--mc-panel)] p-8 shadow-xl">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--mc-active)] text-[var(--mc-accent)]">
          <BriefcaseBusiness size={28} />
        </div>

        <h1 className="text-2xl font-bold text-[var(--mc-text)]">
          Case Management
        </h1>

        <p className="mt-2 text-sm text-[var(--mc-muted)]">
          Ingresa a tu cuenta para continuar
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-sm font-medium text-[var(--mc-muted)]"
          >
            Correo electrónico
          </label>

          <div className="relative">
            <Mail
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--mc-muted)]"
            />

            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="usuario@empresa.com"
              {...register("email")}
              className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] py-3 pl-10 pr-3 text-sm text-[var(--mc-text)] outline-none transition placeholder:text-[var(--mc-muted)]/60 focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/20"
            />
          </div>

          {errors.email && (
            <p className="mt-1 text-xs text-[#ffb4a9]">
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-2 block text-sm font-medium text-[var(--mc-muted)]"
          >
            Contraseña
          </label>

          <div className="relative">
            <LockKeyhole
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--mc-muted)]"
            />

            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Ingresa tu contraseña"
              {...register("password")}
              className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] py-3 pl-10 pr-3 text-sm text-[var(--mc-text)] outline-none transition placeholder:text-[var(--mc-muted)]/60 focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/20"
            />
          </div>

          {errors.password && (
            <p className="mt-1 text-xs text-[#ffb4a9]">
              {errors.password.message}
            </p>
          )}
        </div>
        
        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-sm font-medium text-[var(--mc-accent)] hover:underline"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        {serverError && (
          <div
            role="alert"
            className="rounded-lg border border-[#7a3b34] bg-[#33211e] p-3 text-sm text-[#ffc2b8]"
          >
            {serverError}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-[var(--mc-action)] py-3 text-sm font-semibold text-[var(--mc-action-ink)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Ingresando..." : "Iniciar sesión"}
        </button>
      </form>

      <p className="mt-8 text-center text-xs text-[var(--mc-muted)]">
        Internal case management platform
      </p>
    </div>
  );
}
