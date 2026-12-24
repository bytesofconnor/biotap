"use client";

import type { Species } from "@/domain/types";
import { forceCalloutCopy } from "@/lib/earthForces/speciesForce";

type Props = {
  species: Species;
  scope: "species" | "all";
  onScopeChange: (scope: "species" | "all") => void;
  /** Compact one-line force summary (no scope switcher / legend). */
  compact?: boolean;
};

export function EarthForceCallout({ species, scope, onScopeChange, compact = false }: Props) {
  const copy = forceCalloutCopy(species);
  if (compact) {
    return (
      <div data-testid="earth-force-callout" className="text-left">
        <p className="line-clamp-2 text-[13px] leading-snug text-[var(--ink-primary)]">
          <span
            className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle"
            style={{ background: copy.color }}
            aria-hidden
          />
          <span className="font-semibold">{copy.name}</span>
          <span className="text-[var(--ink-secondary)]"> — {copy.explanation}</span>
        </p>
      </div>
    );
  }
  return (
    <div
      data-testid="earth-force-callout"
      className="rounded-2xl border border-white/12 bg-[#0a130f]/92 p-3 text-left shadow-[0_12px_32px_rgba(0,0,0,0.35)]"
    >
      <div className="flex flex-col gap-2">
        <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
          <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: copy.color }} aria-hidden />
          <span className="font-semibold">{copy.name}</span>
          <span className="text-[var(--ink-secondary)]"> — {copy.explanation}</span>
        </p>
        <div className="inline-flex w-fit max-w-full rounded-full border border-white/10 bg-white/5 p-1" role="group" aria-label="Earth force scope">
          <button
            type="button"
            aria-pressed={scope === "species"}
            onClick={() => onScopeChange("species")}
            className={`inline-flex h-10 cursor-pointer items-center rounded-full px-3 text-xs ${
              scope === "species" ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]" : "text-[var(--ink-secondary)]"
            }`}
          >
            This species
          </button>
          <button
            type="button"
            aria-pressed={scope === "all"}
            onClick={() => onScopeChange("all")}
            className={`inline-flex h-10 cursor-pointer items-center rounded-full px-3 text-xs ${
              scope === "all" ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]" : "text-[var(--ink-secondary)]"
            }`}
          >
            All global forces
          </button>
        </div>
      </div>
      {scope === "all" && (
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-[var(--ink-secondary)]" data-testid="earth-force-legend">
          {[
            ["Cold Currents", "#67e8f9"],
            ["Warm Currents", "#fb9278"],
            ["Wallace's Line", "#f0b35a"],
            ["Mountain Uplift", "#d97757"],
          ].map(([label, color]) => (
            <span key={label} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2 py-1">
              <span className="inline-block h-1.5 w-3 rounded-full" style={{ background: color }} />
              {label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
