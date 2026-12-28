import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import api from "../../lib/api";
import { Building2, Pencil, Scale, Search, Trash2, X } from "lucide-react";

import "./organizations-workspace.css";

type Organization = { id: string; type: "CLINICA" | "FIRMA"; nombre: string; correo: string | null; direccion: string; numero: string | null };
const empty = { nombre: "", correo: "", direccion: "", numero: "" };

const FIELD_LABELS = { nombre: "Name", correo: "Email", direccion: "Address", numero: "Phone" } as Record<string, string>;

const SCOPES: { type: "CLINICA" | "FIRMA"; label: string; icon: typeof Building2 }[] = [
  { type: "CLINICA", label: "Clinics", icon: Building2 },
  { type: "FIRMA", label: "Law Firms", icon: Scale },
];

export default function OrganizationsPage() {
  const [type, setType] = useState<"CLINICA" | "FIRMA">("CLINICA");
  const [items, setItems] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadToken, setReloadToken] = useState(0);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorError, setEditorError] = useState("");
  const [saving, setSaving] = useState(false);
  const editorDialogRef = useRef<HTMLDialogElement | null>(null);
  const editorTriggerRef = useRef<HTMLElement | null>(null);
  const registerButtonRef = useRef<HTMLButtonElement | null>(null);

  // Directory lifecycle: fetch on mount, scope change, and reload requests.
  // State updates happen in the async callbacks so no setState runs
  // synchronously inside the effect body.
  useEffect(() => {
    let cancelled = false;

    api
      .get<Organization[]>(`/organizations?type=${type}`)
      .then((response) => {
        if (!cancelled) setItems(response.data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [type, reloadToken]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return items;

    return items.filter((item) =>
      [item.nombre, item.correo ?? "", item.direccion, item.numero ?? ""].some((value) => value.toLowerCase().includes(query)),
    );
  }, [items, search]);

  const openRegister = () => {
    setForm(empty);
    setEditing(null);
    setEditorError("");
    setEditorOpen(true);
  };

  const edit = (item: Organization) => {
    setEditing(item.id);
    setForm({ nombre: item.nombre, correo: item.correo ?? "", direccion: item.direccion, numero: item.numero ?? "" });
    setEditorError("");
    setEditorOpen(true);
  };

  const dismissEditor = () => {
    setEditorOpen(false);
    setForm(empty);
    setEditing(null);
    setEditorError("");
  };

  // Open the editor as a native modal dialog: showModal() provides the focus
  // trap and keeps the background inert (pointer, keyboard, assistive tech).
  // The opener is remembered so focus returns there on close; when it was
  // removed meanwhile (e.g. a reload dropped its row), the masthead Register
  // button is the fallback target.
  useLayoutEffect(() => {
    if (!editorOpen) return;

    const dialog = editorDialogRef.current;
    if (!dialog) return;

    const fallbackTrigger = registerButtonRef.current;

    editorTriggerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    dialog.showModal();
    dialog.querySelector<HTMLElement>("input")?.focus();

    return () => {
      if (dialog.open) dialog.close();

      const trigger = editorTriggerRef.current;
      if (trigger && trigger.isConnected) trigger.focus();
      else fallbackTrigger?.focus();
      editorTriggerRef.current = null;
    };
  }, [editorOpen]);

  // Reload the current scope: same lifecycle as before (skeleton flashes,
  // list refetches), triggered from handlers instead of the effect body.
  const refresh = () => {
    setLoading(true);
    setReloadToken((token) => token + 1);
  };

  const changeType = (next: "CLINICA" | "FIRMA") => {
    if (next === type) return;

    setType(next);
    setLoading(true);
    setSearch("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();

    setEditorError("");
    setSaving(true);

    try {
      const data = { ...form, type };

      if (editing) await api.put(`/organizations/${editing}`, data);
      else await api.post("/organizations", data);

      setForm(empty);
      setEditing(null);
      setEditorOpen(false);
      refresh();
    } catch {
      setEditorError("Could not save the organization. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  // Escape reaches the dialog as a cancel event; route it through the same
  // guard as the visible close affordances so a pending save is never lost.
  const handleEditorCancel = (event: React.SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();

    if (!saving) dismissEditor();
  };

  const remove = async (id: string) => {
    if (window.confirm("Delete this organization?")) {
      await api.delete(`/organizations/${id}`);
      refresh();
    }
  };

  return (
    <section className="org mc-fade-in">
      <header className="org-heading">
        <div className="org-heading-copy">
          <p className="org-eyebrow">Administration</p>
          <h1 className="org-title">Clinics and Law Firms</h1>
          <p className="org-subtitle">Register and manage your organizations.</p>
        </div>

        <button type="button" className="org-primary" onClick={openRegister} ref={registerButtonRef}>
          <Building2 size={18} aria-hidden="true" />
          Register
        </button>
      </header>

      <div className="org-toolbar">
        <div className="org-scope" role="group" aria-label="Organization type">
          {SCOPES.map(({ type: scopeType, label, icon: Icon }) => (
            <button
              key={scopeType}
              type="button"
              className="org-scope-tab"
              aria-pressed={type === scopeType}
              onClick={() => changeType(scopeType)}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        <div className="org-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            className="org-search-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, email, address or phone..."
            aria-label="Search organizations"
          />
        </div>
      </div>

      <p className="org-summary">
        Showing {filtered.length} of {items.length}
      </p>

      <div className="org-ledger">
        <div className="org-ledger-head">
          <span>Name</span>
          <span>Email</span>
          <span>Address</span>
          <span>Phone</span>
          <span>Actions</span>
        </div>

        <div key={type} className="mc-fade-in">
          {loading ? (
            [0, 1, 2, 3].map((row) => (
              <div className="org-row org-row--skeleton" key={row}>
                <div className="org-cell">
                  <div className="mc-skeleton org-skeleton-bar w-48" />
                </div>
                <div className="org-cell">
                  <div className="mc-skeleton org-skeleton-bar w-56" />
                </div>
                <div className="org-cell hidden sm:block">
                  <div className="mc-skeleton org-skeleton-bar w-64" />
                </div>
                <div className="org-cell hidden sm:block">
                  <div className="mc-skeleton org-skeleton-bar w-24" />
                </div>
              </div>
            ))
          ) : filtered.length === 0 ? (
            <div className="org-empty">
              {items.length === 0 ? <Building2 size={32} aria-hidden="true" /> : <Search size={32} aria-hidden="true" />}
              <p className="org-empty-title">{items.length === 0 ? "No organizations yet" : "No matches"}</p>
              <p className="org-empty-hint">
                {items.length === 0
                  ? "Use the Register button to add the first one."
                  : "Try another search term."}
              </p>
            </div>
          ) : (
            filtered.map((item) => (
              <div className="org-row" key={item.id}>
                <div>
                  <span className="org-cell-label">Name</span>
                  <p className="org-name">{item.nombre}</p>
                </div>
                <div>
                  <span className="org-cell-label">Email</span>
                  <p className="org-cell">{item.correo || "—"}</p>
                </div>
                <div>
                  <span className="org-cell-label">Address</span>
                  <p className="org-cell">{item.direccion}</p>
                </div>
                <div>
                  <span className="org-cell-label">Phone</span>
                  <p className="org-cell">{item.numero || "—"}</p>
                </div>
                <div className="org-row-actions">
                  <button
                    type="button"
                    title="Edit"
                    aria-label={`Edit ${item.nombre}`}
                    onClick={() => edit(item)}
                    className="org-icon-btn text-[var(--mc-accent)] hover:bg-[var(--mc-active)]"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    title="Delete"
                    aria-label={`Delete ${item.nombre}`}
                    onClick={() => remove(item.id)}
                    className="org-icon-btn text-red-300 hover:bg-red-500/10"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {editorOpen && (
        <dialog
          ref={editorDialogRef}
          className="org-modal mc-fade-in"
          aria-labelledby="org-editor-title"
          onCancel={handleEditorCancel}
        >
          <div className="org-modal-head">
            <div>
              <h2 className="org-modal-title" id="org-editor-title">
                {editing ? "Update organization" : "Register organization"}
              </h2>
              <p className="org-modal-subtitle">
                {editing ? "Update the organization's details." : "Register and manage your organizations."}
              </p>
            </div>

            <button
              type="button"
              onClick={dismissEditor}
              disabled={saving}
              aria-label="Close editor"
              className="org-modal-close"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={submit} className="org-form">
            {(["nombre", "correo", "direccion", "numero"] as const).map((field) => (
              <label key={field} className="org-field">
                <span>{FIELD_LABELS[field]}</span>
                <input
                  type={field === "correo" ? "email" : "text"}
                  value={form[field]}
                  onChange={(event) => setForm({ ...form, [field]: event.target.value })}
                  className="org-field-input"
                  autoFocus={field === "nombre"}
                />
              </label>
            ))}

            {editorError && (
              <div role="alert" className="org-form-alert rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
                {editorError}
              </div>
            )}

            <div className="org-form-actions">
              <button type="button" onClick={dismissEditor} disabled={saving} className="org-secondary">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="org-primary">
                {editing ? "Update" : "Register"}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </section>
  );
}
