import { sanitizeSpoilerText } from "./spoiler";
import type { Species } from "./types";

export const HABITAT_HINT_PENALTY = 10;
export const EARTH_FORCE_HINT_PENALTY = 15;
export const MAX_DEDUCTION_HINTS = 2;

export function deductionHintPenalty(hintsUsed: number): number {
  if (hintsUsed >= 2) return HABITAT_HINT_PENALTY + EARTH_FORCE_HINT_PENALTY;
  if (hintsUsed >= 1) return HABITAT_HINT_PENALTY;
  return 0;
}

export function sanitizeHintText(value: string): string {
  return sanitizeSpoilerText(value);
}

export function habitatElevationHint(species: Species): string {
  const habitat = sanitizeHintText(species.fieldNote.habitat) || sanitizeHintText(species.fieldNote.biome) || "Specialized native habitat";
  const elevation = sanitizeHintText(species.fieldNote.elevation) || "Elevation band varies with the habitat";
  return `${habitat} · ${elevation}`;
}
