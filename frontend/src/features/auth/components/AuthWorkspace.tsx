import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import "./auth-workspace.css";

interface AuthWorkspaceProps {
  icon: LucideIcon;
  brand: string;
  logoSrc?: string;
  eyebrow: string;
  title: string;
  lede?: string;
  points?: readonly string[];
  actionLabel: string;
  children: ReactNode;
}

// Shared auth composition: an editorial identity panel (brand, headline,
// supporting copy) beside the form action area on desktop, collapsing to a
// compact single column on mobile. Every string is supplied by the calling
// screen so each flow keeps its shipped product language.
export default function AuthWorkspace({
  icon,
  brand,
  logoSrc,
  eyebrow,
  title,
  lede,
  points,
  actionLabel,
  children,
}: AuthWorkspaceProps) {
  const Icon = icon;

  return (
    <div className="aw-screen">
      <div className="aw-layout">
        <aside className="aw-identity">
          <div className="aw-brand">
            {logoSrc ? (
              <img className="aw-brand-logo" src={logoSrc} alt={brand} />
            ) : (
              <span className="aw-brand-mark">
                <Icon size={20} aria-hidden="true" />
              </span>
            )}
            {!logoSrc && <span className="aw-brand-name">{brand}</span>}
          </div>

          <div className="aw-editorial mc-fade-in">
            <p className="aw-eyebrow">{eyebrow}</p>
            <h1 className="aw-title">{title}</h1>
            {lede && <p className="aw-lede">{lede}</p>}

            {points && points.length > 0 && (
              <ul className="aw-points">
                {points.map((point) => (
                  <li key={point} className="aw-point">
                    <span className="aw-point-dot" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

        <div className="aw-action-col">
          <main className="aw-action mc-fade-in" aria-label={actionLabel}>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
