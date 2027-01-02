import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import axios from "axios";
import {
  Search,
  Plus,
  Users,
  UserCheck,
  UserX,
  RefreshCw,
  X,
  Pencil,
  KeyRound,
  Trash2,
} from "lucide-react";

import {
  userService,
  type ManagedUser,
  type CreateUserPayload,
  type UpdateUserProfilePayload,
} from "../services/userService";

import type { UserRole } from "../types/user.types";
import { useAuth } from "../../auth/hooks/useAuth";

import "./users-workspace.css";

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Administrator",
  MANAGER: "Intake",
  SALES: "Sales",
};

const EMPTY_FORM: CreateUserPayload = {
  full_name: "",
  email: "",
  nickname: "",
  password: "",
  role: "SALES",
};

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;

    if (typeof detail === "string") {
      return detail;
    }

    if (Array.isArray(detail)) {
      return detail
        .map((item: { msg?: string }) => item.msg ?? "")
        .filter(Boolean)
        .join(", ");
    }
  }

  return "An unexpected error occurred. Please try again.";
}

function RoleBadge({ role }: { role: UserRole }) {
  const styles: Record<UserRole, string> = {
    ADMIN: "bg-purple-400/15 text-purple-300",
    MANAGER: "bg-sky-400/15 text-sky-300",
    SALES: "bg-[var(--mc-muted)]/15 text-[var(--mc-line)]",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[role]}`}
    >
      {ROLE_LABELS[role]}
    </span>
  );
}

function CreateUserModal({
  onClose,
  onCreate,
  isCreating,
  error,
  fallbackFocusRef,
}: {
  onClose: () => void;
  onCreate: (payload: CreateUserPayload) => void;
  isCreating: boolean;
  error: string;
  fallbackFocusRef: { current: HTMLElement | null };
}) {
  const [form, setForm] = useState<CreateUserPayload>(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  // Open as a native modal dialog: showModal() provides the focus trap and
  // keeps the background inert. The opener regains focus on close; when it
  // was removed meanwhile, the Create user button is the fallback target.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const fallbackTrigger = fallbackFocusRef.current;

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    dialog.showModal();
    dialog.querySelector<HTMLElement>("input")?.focus();

    return () => {
      if (dialog.open) dialog.close();

      const opener = previouslyFocusedRef.current;
      if (opener && opener.isConnected) opener.focus();
      else fallbackTrigger?.focus();
      previouslyFocusedRef.current = null;
    };
  }, [fallbackFocusRef]);

  // Escape reaches the dialog as a cancel event; route it through the same
  // guard as the visible close affordances so a pending create is never lost.
  const handleCancel = (event: React.SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();

    if (!isCreating) onClose();
  };

  const updateField = <K extends keyof CreateUserPayload>(
    field: K,
    value: CreateUserPayload[K]
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    onCreate({
      ...form,
      full_name: form.full_name.trim(),
      email: form.email.trim().toLowerCase(),
      nickname: form.nickname.trim(),
    });
  };

  return (
    <dialog
      ref={dialogRef}
      className="usr-dialog mc-fade-in rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)] shadow-2xl"
      onCancel={handleCancel}
    >
        <div className="flex items-center justify-between border-b border-[var(--mc-line)] px-6 py-5">
          <div>
            <h2 className="text-lg font-bold text-[var(--mc-text)]">
              Create new user
            </h2>
            <p className="mt-1 text-sm text-[var(--mc-muted)]">
              Add a new account to your workspace.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isCreating}
            aria-label="Close modal"
            className="rounded-lg p-2 text-[var(--mc-muted)] hover:bg-[var(--mc-panel-2)] hover:text-[var(--mc-text)]"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div>
            <label
              htmlFor="full_name"
              className="mb-2 block text-sm font-medium text-[var(--mc-text)]"
            >
              Full name
            </label>

            <input
              id="full_name"
              type="text"
              required
              minLength={2}
              maxLength={150}
              value={form.full_name}
              onChange={(event) =>
                updateField("full_name", event.target.value)
              }
              placeholder="John Smith"
              autoFocus
              className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-4 py-3 text-sm text-[var(--mc-text)] outline-none focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/20"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-[var(--mc-text)]"
            >
              Email address
            </label>

            <input
              id="email"
              type="email"
              required
              maxLength={255}
              value={form.email}
              onChange={(event) =>
                updateField("email", event.target.value)
              }
              placeholder="john@company.com"
              className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-4 py-3 text-sm text-[var(--mc-text)] outline-none focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/20"
            />
          </div>

          <div>
            <label
              htmlFor="nickname"
              className="mb-2 block text-sm font-medium text-[var(--mc-text)]"
            >
              Nickname
            </label>

            <input
              id="nickname"
              type="text"
              required
              minLength={2}
              maxLength={255}
              value={form.nickname}
              onChange={(event) =>
                updateField("nickname", event.target.value)
              }
              placeholder="john.smith"
              className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-4 py-3 text-sm text-[var(--mc-text)] outline-none focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/20"
            />

            <p className="mt-1 text-xs text-[var(--mc-muted)]">
              This is the user's display nickname.
            </p>
          </div>

          <div>
            <label
              htmlFor="role"
              className="mb-2 block text-sm font-medium text-[var(--mc-text)]"
            >
              User role
            </label>

            <select
              id="role"
              value={form.role}
              onChange={(event) =>
                updateField("role", event.target.value as UserRole)
              }
              className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-4 py-3 text-sm text-[var(--mc-text)] outline-none focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/20"
            >
              <option value="SALES">Sales</option>
              <option value="MANAGER">Intake</option>
              <option value="ADMIN">Administrator</option>
            </select>

            <p className="mt-1 text-xs text-[var(--mc-muted)]">
              Administrators have access to all platform management features.
            </p>
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-[var(--mc-text)]"
            >
              Initial password
            </label>

            <div className="flex gap-2">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
                value={form.password}
                onChange={(event) =>
                  updateField("password", event.target.value)
                }
                placeholder="At least 12 characters"
                className="min-w-0 flex-1 rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-4 py-3 text-sm text-[var(--mc-text)] outline-none focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/20"
              />

              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-3 text-xs font-medium text-[var(--mc-text)] hover:bg-[var(--mc-panel)]"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            <p className="mt-1 text-xs text-[var(--mc-muted)]">
              Use at least 12 characters. Share this password with the user
              through a separate, secure channel.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300"
            >
              {error}
            </div>
          )}

          <div className="rounded-lg border border-amber-500/40 bg-amber-400/10 p-3 text-sm text-amber-300">
            Email invitations are not enabled yet. The account will be
            created immediately, but you must communicate the initial
            password to the user separately.
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-[var(--mc-line)] pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isCreating}
              className="rounded-lg border border-[var(--mc-line)] px-5 py-2.5 text-sm font-semibold text-[var(--mc-text)] hover:bg-[var(--mc-panel-2)] disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isCreating}
              className="rounded-lg bg-[var(--mc-action)] px-5 py-2.5 text-sm font-semibold text-[var(--mc-action-ink)] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isCreating ? "Creating..." : "Create user"}
            </button>
          </div>
        </form>
    </dialog>
  );
}

function EditUserModal({
  user,
  onClose,
  onSave,
  isSaving,
  error,
  fallbackFocusRef,
}: {
  user: ManagedUser;
  onClose: () => void;
  onSave: (payload: UpdateUserProfilePayload) => void;
  isSaving: boolean;
  error: string;
  fallbackFocusRef: { current: HTMLElement | null };
}) {
  const [form, setForm] = useState<UpdateUserProfilePayload>({
    full_name: user.full_name,
    email: user.email,
    nickname: user.nickname,
  });
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  // Open as a native modal dialog: showModal() provides the focus trap and
  // keeps the background inert. The opener regains focus on close; when it
  // was removed meanwhile, the Create user button is the fallback target.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const fallbackTrigger = fallbackFocusRef.current;

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    dialog.showModal();
    dialog.querySelector<HTMLElement>("input")?.focus();

    return () => {
      if (dialog.open) dialog.close();

      const opener = previouslyFocusedRef.current;
      if (opener && opener.isConnected) opener.focus();
      else fallbackTrigger?.focus();
      previouslyFocusedRef.current = null;
    };
  }, [fallbackFocusRef]);

  // Escape reaches the dialog as a cancel event; onClose itself still guards
  // against closing while a save is pending.
  const handleCancel = (event: React.SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();

    onClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave({
      full_name: form.full_name.trim(),
      email: form.email.trim().toLowerCase(),
      nickname: form.nickname.trim(),
    });
  };

  return (
    <dialog
      ref={dialogRef}
      className="usr-dialog mc-fade-in rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)] shadow-2xl"
      onCancel={handleCancel}
    >
        <div className="flex items-center justify-between border-b border-[var(--mc-line)] px-6 py-5">
          <div>
            <h2 className="text-lg font-bold text-[var(--mc-text)]">Edit user</h2>
            <p className="mt-1 text-sm text-[var(--mc-muted)]">
              Update {user.full_name}'s name, email, and nickname.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close modal"
            className="rounded-lg p-2 text-[var(--mc-muted)] hover:bg-[var(--mc-panel-2)] hover:text-[var(--mc-text)]"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div>
            <label htmlFor="edit-full-name" className="mb-2 block text-sm font-medium text-[var(--mc-text)]">
              Full name
            </label>
            <input
              id="edit-full-name"
              type="text"
              required
              minLength={2}
              maxLength={150}
              value={form.full_name}
              onChange={(event) => setForm((current) => ({ ...current, full_name: event.target.value }))}
              className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-4 py-3 text-sm text-[var(--mc-text)] outline-none focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/20"
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="edit-email" className="mb-2 block text-sm font-medium text-[var(--mc-text)]">
              Email address
            </label>
            <input
              id="edit-email"
              type="email"
              required
              maxLength={255}
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-4 py-3 text-sm text-[var(--mc-text)] outline-none focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/20"
            />
          </div>

          <div>
            <label htmlFor="edit-nickname" className="mb-2 block text-sm font-medium text-[var(--mc-text)]">
              Nickname
            </label>
            <input
              id="edit-nickname"
              type="text"
              required
              minLength={2}
              maxLength={255}
              value={form.nickname}
              onChange={(event) => setForm((current) => ({ ...current, nickname: event.target.value }))}
              className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-4 py-3 text-sm text-[var(--mc-text)] outline-none focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/20"
            />
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-[var(--mc-line)] pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-lg border border-[var(--mc-line)] px-5 py-2.5 text-sm font-semibold text-[var(--mc-text)] hover:bg-[var(--mc-panel-2)] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-[var(--mc-action)] px-5 py-2.5 text-sm font-semibold text-[var(--mc-action-ink)] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
    </dialog>
  );
}

function TemporaryPasswordModal({
  password,
  expiresInMinutes,
  onClose,
  fallbackFocusRef,
}: {
  password: string;
  expiresInMinutes: number;
  onClose: () => void;
  fallbackFocusRef: { current: HTMLElement | null };
}) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  // Open as a native modal dialog: showModal() provides the focus trap and
  // keeps the background inert. The opener regains focus on close; when it
  // was removed meanwhile, the Create user button is the fallback target.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const fallbackTrigger = fallbackFocusRef.current;

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    dialog.showModal();
    dialog.querySelector<HTMLElement>("button")?.focus();

    return () => {
      if (dialog.open) dialog.close();

      const opener = previouslyFocusedRef.current;
      if (opener && opener.isConnected) opener.focus();
      else fallbackTrigger?.focus();
      previouslyFocusedRef.current = null;
    };
  }, [fallbackFocusRef]);

  // Escape reaches the dialog as a cancel event, mirroring the visible
  // close affordance.
  const handleCancel = (event: React.SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();

    onClose();
  };

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(password);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="usr-dialog usr-dialog--compact mc-fade-in rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)] shadow-2xl"
      onCancel={handleCancel}
    >
        <div className="border-b border-[var(--mc-line)] px-6 py-5">
          <h2 className="text-lg font-bold text-[var(--mc-text)]">
            Temporary password generated
          </h2>
          <p className="mt-1 text-sm text-[var(--mc-muted)]">
            Give this password to the user through a secure channel. They must change it after signing in.
          </p>
        </div>

        <div className="space-y-4 p-6">
          <div className="rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] p-4">
            <code className="block break-all font-mono text-sm text-[var(--mc-text)]">
              {password}
            </code>
          </div>

          <p className="text-sm text-amber-300">
            This password expires in {expiresInMinutes} minutes.
          </p>

          {copyState === "copied" && (
            <p role="status" className="text-sm text-emerald-300">
              Password copied.
            </p>
          )}
          {copyState === "error" && (
            <p role="alert" className="text-sm text-red-300">
              Could not copy automatically. Select and copy the password above.
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-[var(--mc-line)] pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--mc-line)] px-5 py-2.5 text-sm font-semibold text-[var(--mc-text)] hover:bg-[var(--mc-panel-2)]"
            >
              Close
            </button>
            <button
              type="button"
              onClick={copyPassword}
              className="rounded-lg bg-[var(--mc-action)] px-5 py-2.5 text-sm font-semibold text-[var(--mc-action-ink)] hover:brightness-105"
            >
              Copy password
            </button>
          </div>
        </div>
    </dialog>
  );
}

export default function UsersPage() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const createUserButtonRef = useRef<HTMLButtonElement | null>(null);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [createError, setCreateError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [temporaryPasswordResult, setTemporaryPasswordResult] = useState<{
    temporary_password: string;
    expires_in_minutes: number;
  } | null>(null);

  const usersQuery = useQuery({
    queryKey: ["users"],
    queryFn: userService.getUsers,
    staleTime: 30_000,
    retry: 1,
  });

  const createMutation = useMutation({
    mutationFn: userService.createUser,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["users"],
      });

      setShowCreateModal(false);
      setCreateError("");
      setSuccessMessage("User created successfully.");
    },
    onError: (error) => {
      setCreateError(getErrorMessage(error));
    },
  });

  const profileMutation = useMutation({
    mutationFn: ({
      userId,
      payload,
    }: {
      userId: string;
      payload: UpdateUserProfilePayload;
    }) => userService.updateProfile(userId, payload),

    onSuccess: async () => {
      setActionError("");
      setSuccessMessage("User details updated successfully.");
      setEditingUser(null);

      await queryClient.invalidateQueries({
        queryKey: ["users"],
      });
    },

    onError: (error) => {
      setActionError(getErrorMessage(error));
    },
  });

  const passwordResetMutation = useMutation({
    mutationFn: userService.resetPassword,

    onSuccess: (result) => {
      setActionError("");
      setSuccessMessage(
        "Temporary password generated. Share it with the user securely.",
      );
      setTemporaryPasswordResult({
        temporary_password: result.temporary_password,
        expires_in_minutes: result.expires_in_minutes,
      });
    },

    onError: (error) => {
      setActionError(getErrorMessage(error));
    },
  });

  const roleMutation = useMutation({
    mutationFn: ({
      userId,
      role,
    }: {
      userId: string;
      role: UserRole;
    }) => userService.updateRole(userId, { role }),

    onSuccess: async () => {
      setActionError("");
      setSuccessMessage("User role updated successfully.");

      await queryClient.invalidateQueries({
        queryKey: ["users"],
      });
    },

    onError: (error) => {
      setActionError(getErrorMessage(error));
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({
      userId,
      is_active,
    }: {
      userId: string;
      is_active: boolean;
    }) => userService.updateStatus(userId, { is_active }),

    onSuccess: async () => {
      setActionError("");
      setSuccessMessage("User status updated successfully.");

      await queryClient.invalidateQueries({
        queryKey: ["users"],
      });
    },

    onError: (error) => {
      setActionError(getErrorMessage(error));
    },
  });


  const deleteMutation = useMutation({
    mutationFn: userService.deleteUser,
    onSuccess: async () => {
      setActionError("");
      setSuccessMessage("User deleted from management lists. Historical cases, comments, chats and reports have been preserved.");
      await queryClient.invalidateQueries({ queryKey: ["users"] });
      await queryClient.invalidateQueries({ queryKey: ["user-activity"] });
      await queryClient.invalidateQueries({ queryKey: ["seller-chats"] });
      await queryClient.invalidateQueries({ queryKey: ["sales-users"] });
      await queryClient.invalidateQueries({ queryKey: ["report-agents"] });
      await queryClient.invalidateQueries({ queryKey: ["assignees"] });
    },
    onError: (error) => {
      setActionError(getErrorMessage(error));
    },
  });

  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);

  const filteredUsers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !normalizedSearch ||
        user.full_name.toLowerCase().includes(normalizedSearch) ||
        user.email.toLowerCase().includes(normalizedSearch) ||
        user.nickname.toLowerCase().includes(normalizedSearch);

      const matchesRole =
        roleFilter === "ALL" || user.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const activeUsers = users.filter((user) => user.is_active).length;
  const inactiveUsers = users.length - activeUsers;

  const handleCreate = (payload: CreateUserPayload) => {
    setCreateError("");
    setSuccessMessage("");
    createMutation.mutate(payload);
  };

  const handleEditProfile = (user: ManagedUser) => {
    setActionError("");
    setSuccessMessage("");
    setEditingUser(user);
  };

  const handleSaveProfile = (payload: UpdateUserProfilePayload) => {
    if (!editingUser) return;

    setActionError("");
    setSuccessMessage("");
    profileMutation.mutate({
      userId: editingUser.id,
      payload,
    });
  };

  const handlePasswordReset = (user: ManagedUser) => {
    if (!user.is_active) return;

    const confirmed = window.confirm(
      `Generate a temporary password for ${user.full_name} (${user.email})? It will be shown only to you, and you must share it securely. The user must change it after signing in.`,
    );

    if (!confirmed) return;

    setTemporaryPasswordResult(null);
    passwordResetMutation.reset();
    setSuccessMessage("");
    setActionError("");
    passwordResetMutation.mutate(user.id);
  };

  const handleRoleChange = (
    user: ManagedUser,
    role: UserRole
  ) => {
    if (user.role === role) return;

    const confirmed = window.confirm(
      `Change ${user.full_name}'s role to ${ROLE_LABELS[role]}?`
    );

    if (!confirmed) return;

    setSuccessMessage("");
    setActionError("");

    roleMutation.mutate({
      userId: user.id,
      role,
    });
  };

  const handleStatusChange = (user: ManagedUser) => {
    const nextStatus = !user.is_active;

    const confirmed = window.confirm(
      `${nextStatus ? "Activate" : "Deactivate"} ${user.full_name}?`
    );

    if (!confirmed) return;

    setSuccessMessage("");
    setActionError("");

    statusMutation.mutate({
      userId: user.id,
      is_active: nextStatus,
    });
  };

  const handleDeleteUser = (user: ManagedUser) => {
    if (user.id === currentUser?.id) return;

    const confirmed = window.confirm(
      `Delete the account for ${user.full_name} (${user.email})? They will immediately lose access and disappear from user management and user-selection lists. Historical cases, comments, chats and reports will be preserved. This action cannot be undone from this screen.`,
    );
    if (!confirmed) return;

    setSuccessMessage("");
    setActionError("");
    deleteMutation.mutate(user.id);
  };

  return (
    <section className="mc-fade-in space-y-6">
      <header className="usr-heading">
        <div className="usr-heading-copy">
          <p className="usr-eyebrow">Administration</p>

          <h1 className="usr-title">
            <Users size={22} aria-hidden="true" />
            User Management
          </h1>

          <p className="usr-subtitle">
            Create accounts and manage platform access.
          </p>
        </div>

        <button
          type="button"
          ref={createUserButtonRef}
          onClick={() => {
            setCreateError("");
            setShowCreateModal(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--mc-action)] px-4 py-2.5 text-sm font-semibold text-[var(--mc-action-ink)] shadow-sm hover:brightness-105"
        >
          <Plus size={18} />
          Create user
        </button>
      </header>

      <div className="usr-stats">
        <div className="usr-stat">
          <Users className="text-[var(--mc-accent)]" size={20} aria-hidden="true" />
          <div>
            <p className="usr-stat-label">Total users</p>
            <p className="usr-stat-value">{users.length}</p>
          </div>
        </div>

        <div className="usr-stat">
          <UserCheck className="text-emerald-400" size={20} aria-hidden="true" />
          <div>
            <p className="usr-stat-label">Active users</p>
            <p className="usr-stat-value">{activeUsers}</p>
          </div>
        </div>

        <div className="usr-stat">
          <UserX className="text-amber-400" size={20} aria-hidden="true" />
          <div>
            <p className="usr-stat-label">Inactive users</p>
            <p className="usr-stat-value">{inactiveUsers}</p>
          </div>
        </div>
      </div>

      {(successMessage || actionError) && (
        <div
          role={actionError ? "alert" : "status"}
          className={`flex items-center justify-between rounded-lg border p-3 text-sm ${
            actionError
              ? "border-red-500/40 bg-red-500/10 text-red-300"
              : "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
          }`}
        >
          <span>{actionError || successMessage}</span>
          <button
            type="button"
            onClick={() => {
              setActionError("");
              setSuccessMessage("");
            }}
            aria-label="Dismiss message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)] shadow-sm">
        <div className="flex flex-col gap-3 border-b border-[var(--mc-line)] p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--mc-muted)]"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, email or nickname..."
              className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] py-2.5 pl-10 pr-4 text-sm text-[var(--mc-text)] outline-none focus:border-[var(--mc-accent)] focus:ring-2 focus:ring-[var(--mc-accent)]/20"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            className="rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-3 py-2.5 text-sm text-[var(--mc-text)] outline-none focus:border-[var(--mc-accent)]"
          >
            <option value="ALL">All roles</option>
            <option value="ADMIN">Administrators</option>
            <option value="MANAGER">Intake</option>
            <option value="SALES">Sales</option>
          </select>

          <button
            type="button"
            onClick={() =>
              queryClient.invalidateQueries({ queryKey: ["users"] })
            }
            disabled={usersQuery.isFetching}
            aria-label="Refresh users"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--mc-line)] px-3 py-2.5 text-sm text-[var(--mc-text)] hover:bg-[var(--mc-panel-2)] disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={usersQuery.isFetching ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {usersQuery.isLoading ? (
          <div
            role="status"
            aria-label="Loading users"
            className="min-h-64 space-y-4 p-4 sm:p-5"
          >
            <p className="sr-only">Loading users...</p>

            {[0, 1, 2, 3, 4, 5].map((index) => (
              <div key={index} className="flex items-center gap-4">
                <div className="mc-skeleton h-10 w-10 shrink-0 rounded-full" />

                <div className="flex-1 space-y-2">
                  <div className="mc-skeleton h-4 w-1/3 rounded-full" />

                  <div className="mc-skeleton h-3 w-1/2 rounded-full" />
                </div>

                <div className="mc-skeleton h-8 w-24 rounded-lg" />

                <div className="mc-skeleton hidden h-8 w-40 rounded-lg sm:block" />
              </div>
            ))}
          </div>
        ) : usersQuery.isError ? (
          <div className="p-8 text-center">
            <p className="text-sm text-red-300">
              {getErrorMessage(usersQuery.error)}
            </p>

            <button
              type="button"
              onClick={() => usersQuery.refetch()}
              className="mt-4 text-sm font-semibold text-[var(--mc-accent)] hover:brightness-110"
            >
              Try again
            </button>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center p-8 text-center">
            <Users size={32} className="text-[var(--mc-line)]" />

            <p className="mt-3 font-medium text-[var(--mc-text)]">
              No users found
            </p>

            <p className="mt-1 text-sm text-[var(--mc-muted)]">
              Try another search or create a new user.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead className="bg-[var(--mc-panel-2)] text-xs uppercase tracking-wide text-[var(--mc-muted)]">
                  <tr>
                    <th className="px-5 py-4 font-semibold">User</th>
                    <th className="px-5 py-4 font-semibold">Nickname</th>
                    <th className="px-5 py-4 font-semibold">Role</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[var(--mc-line)]">
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-[var(--mc-panel-2)]">
                      <td className="px-5 py-4">
                        <p className="font-medium text-[var(--mc-text)]">
                          {user.full_name}
                        </p>
                        <p className="mt-1 text-xs text-[var(--mc-muted)]">
                          {user.email}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-[var(--mc-text)]">
                        {user.nickname}
                      </td>

                      <td className="px-5 py-4">
                        <select
                          aria-label={`Role for ${user.full_name}`}
                          value={user.role}
                          disabled={roleMutation.isPending}
                          onChange={(event) =>
                            handleRoleChange(
                              user,
                              event.target.value as UserRole
                            )
                          }
                          className="rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-2 py-2 text-sm text-[var(--mc-text)] outline-none focus:border-[var(--mc-accent)] disabled:opacity-50"
                        >
                          <option value="SALES">Sales</option>
                          <option value="MANAGER">Intake</option>
                          <option value="ADMIN">Administrator</option>
                        </select>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-2 text-xs font-semibold ${
                            user.is_active
                              ? "text-emerald-300"
                              : "text-[var(--mc-muted)]"
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              user.is_active
                                ? "bg-emerald-400"
                                : "bg-[var(--mc-muted)]"
                            }`}
                          />
                          {user.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={!user.is_active || passwordResetMutation.isPending}
                            onClick={() => handlePasswordReset(user)}
                            aria-label={`Reset password for ${user.full_name}`}
                            title={
                              user.is_active
                                ? "Generate and show a temporary password"
                                : "Reactivate the account before resetting its password"
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400/15 px-2.5 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-400/25 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <KeyRound size={15} />
                            {passwordResetMutation.isPending &&
                            passwordResetMutation.variables === user.id
                              ? "Generating..."
                              : "Generate temporary password"}
                          </button>
                          {user.id !== currentUser?.id && (
                            <button
                              type="button"
                              onClick={() => handleEditProfile(user)}
                              aria-label={`Edit details for ${user.full_name}`}
                              title="Edit user details"
                              className="rounded-lg p-2 text-[var(--mc-muted)] hover:bg-[var(--mc-active)] hover:text-[var(--mc-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--mc-accent)]"
                            >
                              <Pencil size={16} />
                            </button>
                          )}
                          {user.id !== currentUser?.id && (
                            <button
                              type="button"
                              disabled={deleteMutation.isPending}
                              onClick={() => handleDeleteUser(user)}
                              aria-label={`Delete user ${user.full_name}`}
                              title="Delete user from user lists (preserves history)"
                              className="rounded-lg p-2 text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={statusMutation.isPending}
                            onClick={() => handleStatusChange(user)}
                            className={`rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
                              user.is_active
                                ? "bg-red-500/10 text-red-300 hover:bg-red-500/20"
                                : "bg-emerald-500/10 text-emerald-300 hover:bg-emerald-400/20"
                            }`}
                          >
                            {user.is_active ? "Deactivate" : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-[var(--mc-line)] md:hidden">
              {filteredUsers.map((user) => (
                <div key={user.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[var(--mc-text)]">
                        {user.full_name}
                      </p>
                      <p className="break-all text-xs text-[var(--mc-muted)]">
                        {user.email}
                      </p>
                      <p className="mt-1 text-xs text-[var(--mc-muted)]">
                        @{user.nickname}
                      </p>
                    </div>

                    <RoleBadge role={user.role} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="sr-only" htmlFor={`mobile-role-${user.id}`}>
                      Role for {user.full_name}
                    </label>

                    <select
                      id={`mobile-role-${user.id}`}
                      value={user.role}
                      disabled={roleMutation.isPending}
                      onChange={(event) =>
                        handleRoleChange(
                          user,
                          event.target.value as UserRole
                        )
                      }
                      className="min-w-0 flex-1 rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-3 py-2 text-sm text-[var(--mc-text)]"
                    >
                      <option value="SALES">Sales</option>
                      <option value="MANAGER">Intake</option>
                      <option value="ADMIN">Administrator</option>
                    </select>

                    <button
                      type="button"
                      disabled={!user.is_active || passwordResetMutation.isPending}
                      onClick={() => handlePasswordReset(user)}
                      aria-label={`Reset password for ${user.full_name}`}
                      title={
                        user.is_active
                          ? "Send a temporary password by email"
                          : "Reactivate the account before resetting its password"
                      }
                      className="rounded-lg bg-amber-400/15 p-2 text-amber-300 hover:bg-amber-400/25 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <KeyRound size={16} />
                    </button>
                    {user.id !== currentUser?.id && (
                      <button
                        type="button"
                        onClick={() => handleEditProfile(user)}
                        aria-label={`Edit details for ${user.full_name}`}
                        title="Edit user details"
                        className="rounded-lg p-2 text-[var(--mc-muted)] hover:bg-[var(--mc-active)] hover:text-[var(--mc-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--mc-accent)]"
                      >
                        <Pencil size={16} />
                      </button>
                    )}
                    {user.id !== currentUser?.id && (
                      <button
                        type="button"
                        disabled={deleteMutation.isPending}
                        onClick={() => handleDeleteUser(user)}
                        aria-label={`Delete user ${user.full_name}`}
                        title="Delete user from user lists (preserves history)"
                        className="rounded-lg p-2 text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={statusMutation.isPending}
                      onClick={() => handleStatusChange(user)}
                      className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                        user.is_active
                          ? "bg-red-500/10 text-red-300"
                          : "bg-emerald-500/10 text-emerald-300"
                      }`}
                    >
                      {user.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="border-t border-[var(--mc-line)] px-5 py-3 text-xs text-[var(--mc-muted)]">
          Showing {filteredUsers.length} of {users.length} users
        </div>
      </div>

      {temporaryPasswordResult && (
        <TemporaryPasswordModal
          password={temporaryPasswordResult.temporary_password}
          expiresInMinutes={temporaryPasswordResult.expires_in_minutes}
          fallbackFocusRef={createUserButtonRef}
          onClose={() => {
            setTemporaryPasswordResult(null);
            passwordResetMutation.reset();
          }}
        />
      )}

      {editingUser && (
        <EditUserModal
          user={editingUser}
          fallbackFocusRef={createUserButtonRef}
          onClose={() => {
            if (!profileMutation.isPending) setEditingUser(null);
          }}
          onSave={handleSaveProfile}
          isSaving={profileMutation.isPending}
          error={actionError}
        />
      )}

      {showCreateModal && (
        <CreateUserModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreate}
          isCreating={createMutation.isPending}
          error={createError}
          fallbackFocusRef={createUserButtonRef}
        />
      )}
    </section>
  );
}