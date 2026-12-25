import { Construction } from "lucide-react";

interface ModulePlaceholderProps {
  title: string;
  description: string;
}

export default function ModulePlaceholder({
  title,
  description,
}: ModulePlaceholderProps) {
  return (
    <section className="mc-fade-in space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--mc-text)]">
          {title}
        </h1>

        <p className="mt-1 text-sm text-[var(--mc-muted)]">
          {description}
        </p>
      </div>

      <div className="flex min-h-72 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--mc-line)] bg-[var(--mc-panel)] p-8 text-center">
        <div className="rounded-full bg-[var(--mc-active)] p-4 text-[var(--mc-accent)]">
          <Construction size={28} />
        </div>

        <h2 className="mt-4 font-semibold text-[var(--mc-text)]">
          Module under development
        </h2>

        <p className="mt-2 max-w-md text-sm text-[var(--mc-muted)]">
          This section will be implemented in the next development stages.
        </p>
      </div>
    </section>
  );
}
