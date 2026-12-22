"use client";

import type { ForcesFocus } from "@/lib/earthForces/earthForcesLayers";

type Props = {
  focus: ForcesFocus;
  onShowAll?: () => void;
  className?: string;
};

const SWATCHES: Array<{ id: ForcesFocus | "warm"; label: string; color: string; dashed?: boolean; category: ForcesFocus }> = [
  { id: "currents", label: "Cold Currents", color: "#67e8f9", dashed: true, category: "currents" },
  { id: "warm", label: "Warm Currents", color: "#fb9278", dashed: true, category: "currents" },
  { id: "trench", label: "Wallace's Line", color: "#f0b35a", dashed: true, category: "trench" },
  { id: "uplift", label: "Mountain Uplift", color: "#d97757", category: "uplift" },
];

export function EarthForcesLegend({ focus, onShowAll, className }: Props) {
  return (
    <div
      className={`pointer-events-auto flex max-w-[min(92vw,420px)] flex-wrap items-center gap-2 rounded-full bg-[rgba(17,25,23,0.86)] px-3 py-1.5 text-[11px] text-[#eef3ee] ${className ?? ""}`}
    >
      {SWATCHES.map((swatch) => {
        const dim = focus !== "all" && swatch.category !== focus;
        return (
          <span key={swatch.id} className="inline-flex items-center gap-1" style={{ opacity: dim ? 0.35 : 1 }}>
            <span
              className="inline-block h-0.5 w-3.5 rounded-full"
              style={{
                background: swatch.dashed
                  ? `repeating-linear-gradient(90deg, ${swatch.color} 0 4px, transparent 4px 7px)`
                  : swatch.color,
              }}
            />
            {swatch.label}
          </span>
        );
      })}
      {focus !== "all" && onShowAll && (
        <button
          type="button"
          onClick={onShowAll}
          className="rounded-full border border-[#e6a84c]/45 px-2 py-0.5 text-[11px] text-[#e6a84c]"
        >
          Show all
        </button>
      )}
    </div>
  );
}
