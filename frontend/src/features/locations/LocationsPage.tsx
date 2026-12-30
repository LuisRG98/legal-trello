import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../../lib/api";

interface LocationItem {
  id: string;
  name: string;
  is_active: boolean;
}

export default function LocationsPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const locationsQuery = useQuery({
    queryKey: ["admin-locations"],
    queryFn: async () => (await api.get<LocationItem[]>("/locations/admin/all")).data,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editingId) {
        return api.put("/locations/" + editingId, { name: name.trim() });
      }
      return api.post("/locations", { name: name.trim() });
    },
    onSuccess: async () => {
      setName("");
      setEditingId(null);
      await queryClient.invalidateQueries({ queryKey: ["admin-locations"] });
      await queryClient.invalidateQueries({ queryKey: ["active-locations"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete("/locations/" + id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-locations"] });
      await queryClient.invalidateQueries({ queryKey: ["active-locations"] });
    },
  });

  const locations = locationsQuery.data ?? [];
  const activeLocations = locations.filter((item) => item.is_active);
  const deletedLocations = locations.filter((item) => !item.is_active);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || saveMutation.isPending) return;
    saveMutation.mutate();
  }

  return (
    <section className="mx-auto max-w-4xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-[var(--mc-text)]">Locations</h1>
        <p className="mt-1 text-sm text-[var(--mc-muted)]">Manage the active locations available across cases and reports.</p>
      </header>

      <form onSubmit={submit} className="flex flex-wrap gap-2 rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)] p-4">
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={50} minLength={2} required placeholder="Location name" className="min-w-0 flex-1 rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel-2)] px-3 py-2 text-sm text-[var(--mc-text)]" />
        <button disabled={saveMutation.isPending} className="rounded-lg bg-[var(--mc-action)] px-4 py-2 text-sm font-semibold text-[var(--mc-action-ink)] disabled:opacity-50">
          {saveMutation.isPending ? "Saving..." : editingId ? "Save changes" : "Add location"}
        </button>
        {editingId && <button type="button" onClick={() => { setEditingId(null); setName(""); }} className="rounded-lg border border-[var(--mc-line)] px-4 py-2 text-sm text-[var(--mc-muted)]">Cancel</button>}
      </form>

      {saveMutation.isError && <p role="alert" className="text-sm text-[var(--mc-action)]">Could not save the location. Check whether the name already exists.</p>}
      {deleteMutation.isError && <p role="alert" className="text-sm text-[var(--mc-action)]">Could not delete the location.</p>}

      <section className="overflow-hidden rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)]">
        <div className="border-b border-[var(--mc-line)] px-4 py-3">
          <h2 className="font-semibold text-[var(--mc-text)]">Active locations ({activeLocations.length})</h2>
        </div>
        {locationsQuery.isLoading ? <p className="p-4 text-sm text-[var(--mc-muted)]">Loading...</p> : activeLocations.length === 0 ? <p className="p-4 text-sm text-[var(--mc-muted)]">No active locations.</p> : activeLocations.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-3 border-b border-[var(--mc-line)] px-4 py-3 last:border-0">
            <span className="text-sm font-medium text-[var(--mc-text)]">{item.name}</span>
            <div className="flex gap-2">
              <button type="button" onClick={() => { setEditingId(item.id); setName(item.name); }} className="rounded-md border border-[var(--mc-line)] px-3 py-1.5 text-xs text-[var(--mc-muted)]">Edit</button>
              <button type="button" disabled={deleteMutation.isPending} onClick={() => { if (window.confirm("Delete " + item.name + "? Existing cases will keep the location internally, but it will no longer appear in the application.")) deleteMutation.mutate(item.id); }} className="rounded-md border border-[var(--mc-line)] px-3 py-1.5 text-xs text-[var(--mc-action)]">Delete</button>
            </div>
          </div>
        ))}
      </section>

      {deletedLocations.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)]">
          <div className="border-b border-[var(--mc-line)] px-4 py-3">
            <h2 className="font-semibold text-[var(--mc-muted)]">Deleted locations ({deletedLocations.length})</h2>
            <p className="mt-1 text-xs text-[var(--mc-muted)]">These names are retained internally for existing case records and are not offered in selectors or reports.</p>
          </div>
          {deletedLocations.map((item) => (
            <div key={item.id} className="flex items-center justify-between px-4 py-3">
              <span className="text-sm text-[var(--mc-muted)]">{item.name}</span>
              <button type="button" onClick={() => { setName(item.name); setEditingId(null); saveMutation.mutate(); }} className="text-xs font-medium text-[var(--mc-accent)]">Restore</button>
            </div>
          ))}
        </section>
      )}
    </section>
  );
}
