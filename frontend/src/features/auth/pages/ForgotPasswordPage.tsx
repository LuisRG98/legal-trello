import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import { ArrowLeft, Mail, Send } from "lucide-react";

import authService from "../services/authService";
import AuthWorkspace from "../components/AuthWorkspace";

const forgotPasswordSchema = z.object({
  email: z
    .string()
    .email("Ingresa un correo electrónico válido."),
});

type ForgotPasswordValues = z.infer<
  typeof forgotPasswordSchema
>;

export default function ForgotPasswordPage() {
  const [successMessage, setSuccessMessage] = useState("");
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async (values: ForgotPasswordValues) => {
    setSuccessMessage("");
    setServerError("");

    try {
      const response = await authService.forgotPassword(values);

      setSuccessMessage(response.message);
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        setServerError(
          error.response?.data?.detail ??
            "No fue posible procesar la solicitud. Inténtalo nuevamente."
        );
      } else {
        setServerError("Ocurrió un error inesperado.");
      }
    }
  };

  return (
    <AuthWorkspace
      icon={Mail}
      brand="Case Management"
      eyebrow="Account recovery"
      title="Forgot password?"
      lede="Enter your email address and we will send you instructions to reset your password."
      actionLabel="Password recovery"
    >
      {successMessage ? (
        <div
          role="status"
          className="rounded-lg border border-[var(--mc-line)] bg-[var(--mc-active)] p-4 text-sm text-[var(--mc-accent)]"
        >
          {successMessage}
        </div>
      ) : (
        <>
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5"
          >
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-[var(--mc-muted)]"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="user@company.com"
                {...register("email")}
                className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-4 py-3 text-sm text-[var(--mc-text)] outline-none transition placeholder:text-[var(--mc-muted)]/60 focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/20"
              />

              {errors.email && (
                <p className="mt-1 text-xs text-[#ffb4a9]">
                  {errors.email.message}
                </p>
              )}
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
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--mc-action)] py-3 text-sm font-semibold text-[var(--mc-action-ink)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send size={16} />

              {isSubmitting
                ? "Sending..."
                : "Send recovery instructions"}
            </button>
          </form>

          <div className="mt-8 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 text-sm font-medium text-[var(--mc-accent)] hover:underline"
            >
              <ArrowLeft size={16} />
              Back to login
            </Link>
          </div>
        </>
      )}
    </AuthWorkspace>
  );
}
