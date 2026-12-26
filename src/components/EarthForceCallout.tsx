"use client";

import type { Species } from "@/domain/types";
import { forceCalloutCopy } from "@/lib/earthForces/speciesForce";

type Props = {
  species: Species;
  scope: "species" | "all";
  onScopeChange: (scope: "species" | "all") => void;
  onClearForces?: () => void;
};

export function EarthForceCallout({ species, scope, onScopeChange, onClearForces }: Props) {
  const copy = forceCalloutCopy(species);
  return (
    <div
      data-testid="earth-force-callout"
      className="rounded-2xl border border-white/12 bg-[#0a130f]/92 p-3 text-left shadow-[0_12px_32px_rgba(0,0,0,0.35)]"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
          <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: copy.color }} aria-hidden />
          <span className="font-semibold">{copy.name}</span>
        </p>
        {onClearForces && (
          <button
            type="button"
            data-testid="hide-forces-chip"
            onClick={onClearForces}
            className="inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border border-white/15 px-3 text-[12px] text-[var(--ink-secondary)]"
          >
            Hide forces
          </button>
        )}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]" data-testid="earth-force-species-why">
        {copy.explanation}
      </p>
      {scope === "species" && copy.featureSummary && (
        <p className="mt-1.5 text-[12px] leading-snug text-[var(--ink-muted)]">{copy.featureSummary}</p>
      )}
      <div className="mt-3 inline-flex w-fit max-w-full rounded-full border border-white/10 bg-white/5 p-1" role="group" aria-label="Earth force scope">
        <button
          type="button"
          aria-pressed={scope === "species"}
          onClick={() => onScopeChange("species")}
          className={`inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-xs ${
            scope === "species" ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]" : "text-[var(--ink-secondary)]"
          }`}
        >
          This species
        </button>
        <button
          type="button"
          aria-pressed={scope === "all"}
          onClick={() => onScopeChange("all")}
          className={`inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-xs ${
            scope === "all" ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]" : "text-[var(--ink-secondary)]"
          }`}
        >
          All global forces
        </button>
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
