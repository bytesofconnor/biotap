// BioTap Wave 5 — Earth Forces layer ids + pure visibility state (Upgrade #22).
// Suggested path: src/lib/earthForces/earthForcesLayers.ts
import type { ForceCategory, ForceType } from "./drivers";

export const EARTH_FORCES_SOURCE_ID = "earth-forces";

export const EARTH_FORCES_LAYER_IDS = [
  "earth-forces-uplift-casing",
  "earth-forces-uplift",
  "earth-forces-cold",
  "earth-forces-warm",
  "earth-forces-trench-casing",
  "earth-forces-trench",
] as const;
export type EarthForcesLayerId = (typeof EARTH_FORCES_LAYER_IDS)[number];

const LAYER_FORCE_TYPES: Record<EarthForcesLayerId, ForceType[]> = {
  "earth-forces-uplift-casing": ["uplift"],
  "earth-forces-uplift": ["uplift"],
  "earth-forces-cold": ["cold_current"],
  "earth-forces-warm": ["warm_current"],
  "earth-forces-trench-casing": ["trench"],
  "earth-forces-trench": ["trench"],
};

export type ForcesFocus = ForceCategory | "all";

/** Pure: which layers are visible. Apply with map.setLayoutProperty(id, "visibility", state). */
export function earthForcesLayerStates(opts: { enabled: boolean; focus: ForcesFocus }): Record<EarthForcesLayerId, "visible" | "none"> {
  const shown = new Set(opts.focus === "all" ? [] : forceTypesOf(opts.focus));
  const out = {} as Record<EarthForcesLayerId, "visible" | "none">;
  for (const id of EARTH_FORCES_LAYER_IDS) {
    const inFocus = opts.focus === "all" || LAYER_FORCE_TYPES[id].some((t) => shown.has(t));
    out[id] = opts.enabled && inFocus ? "visible" : "none";
  }
  return out;
}

function forceTypesOf(cat: ForceCategory): ForceType[] {
  if (cat === "trench") return ["trench"];
  if (cat === "currents") return ["cold_current", "warm_current"];
  return ["uplift"];
}
