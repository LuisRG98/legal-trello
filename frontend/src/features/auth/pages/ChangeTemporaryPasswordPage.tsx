import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import {
  LockKeyhole,
  ShieldCheck,
  LogOut,
} from "lucide-react";

import { useAuth } from "../hooks/useAuth";

const schema = z
  .object({
    password: z
      .string()
      .min(12, "Use at least 12 characters.")
      .max(128, "Password cannot exceed 128 characters."),

    confirmPassword: z.string().min(
      1,
      "Please confirm your password."
    ),
  })
  .refine(
    (values) => values.password === values.confirmPassword,
    {
      message: "Passwords do not match.",
      path: ["confirmPassword"],
    }
  );

type FormValues = z.infer<typeof schema>;

export default function ChangeTemporaryPasswordPage() {
  const {
    changeTemporaryPassword,
    logout,
    mustChangePassword,
  } = useAuth();

  const navigate = useNavigate();

  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: FormValues) => {
    setServerError("");

    try {
      await changeTemporaryPassword(values.password);

      navigate("/login", {
        replace: true,
        state: {
          message: "Your password was changed. Please sign in again.",
        },
      });
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const detail = error.response?.data?.detail;

        setServerError(
          typeof detail === "string"
            ? detail
            : "Unable to change your password. Please try again."
        );
      } else {
        setServerError("An unexpected error occurred.");
      }
    }
  };

  if (!mustChangePassword) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--mc-bg)]">
        <div className="mc-fade-in rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)] p-8 text-center shadow">
          <p className="text-[var(--mc-muted)]">
            No password change is pending.
          </p>

          <Link
            to="/login"
            className="mt-4 inline-block text-sm font-semibold text-[var(--mc-accent)] hover:underline"
          >
            Return to login
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--mc-bg)] px-4 py-10">
      <section className="mc-fade-in w-full max-w-md rounded-2xl border border-[var(--mc-line)] bg-[var(--mc-panel)] p-8 shadow-xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--mc-active)] text-[var(--mc-accent)]">
            <ShieldCheck size={28} />
          </div>

          <h1 className="text-2xl font-bold text-[var(--mc-text)]">
            Set your new password
          </h1>

          <p className="mt-2 text-sm leading-6 text-[var(--mc-muted)]">
            Your account was provided with a temporary password.
            Before accessing Case Management, you must create
            your own permanent password.
          </p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-5"
        >
          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-[var(--mc-muted)]"
            >
              New password
            </label>

            <div className="relative">
              <LockKeyhole
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--mc-muted)]"
              />

              <input
                id="password"
                type="password"
                autoComplete="new-password"
                placeholder="At least 12 characters"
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

          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-2 block text-sm font-medium text-[var(--mc-muted)]"
            >
              Confirm new password
            </label>

            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Repeat your new password"
              {...register("confirmPassword")}
              className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-4 py-3 text-sm text-[var(--mc-text)] outline-none transition placeholder:text-[var(--mc-muted)]/60 focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/20"
            />

            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-[#ffb4a9]">
                {errors.confirmPassword.message}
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
            className="w-full rounded-lg bg-[var(--mc-action)] py-3 text-sm font-semibold text-[var(--mc-action-ink)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting
              ? "Updating password..."
              : "Save new password"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            logout();
            navigate("/login", { replace: true });
          }}
          className="mt-6 flex w-full items-center justify-center gap-2 text-sm text-[var(--mc-muted)] transition hover:text-[var(--mc-text)]"
        >
          <LogOut size={16} />
          Sign out
        </button>
      </section>
    </main>
  );
}