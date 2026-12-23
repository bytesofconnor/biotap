import { hashString, mulberry32 } from "@/domain/daily";

export type UnitMultipliers = number[];

/**
 * Deterministic round order for a path unit or check.
 * - Lists with ≤5 species: play all, rotated by attempt.
 * - Longer lists: take 5 via rotation + shuffle of the window.
 * Multipliers: 5→[1,1,2,3,3], 4→[1,1,2,3], 3→[1,2,3]
 */
export function multipliersForCount(count: number): UnitMultipliers {
  if (count <= 3) return [1, 2, 3].slice(0, count);
  if (count === 4) return [1, 1, 2, 3];
  return [1, 1, 2, 3, 3];
}

export function unitSeed(pathSlug: string, unitSlug: string, attempt = 0): number {
  return hashString(`path:${pathSlug}:${unitSlug}:${attempt}`);
}

export function selectUnitRounds(options: {
  pathSlug: string;
  unitSlug: string;
  speciesIds: string[];
  attempt?: number;
}): { speciesIds: string[]; multipliers: UnitMultipliers; seed: number } {
  const attempt = options.attempt ?? 0;
  const seed = unitSeed(options.pathSlug, options.unitSlug, attempt);
  const rng = mulberry32(seed);
  const pool = [...options.speciesIds];
  if (pool.length === 0) {
    return { speciesIds: [], multipliers: [], seed };
  }

  const target = Math.min(5, pool.length);
  // Rotate starting index by attempt for deterministic replay variety.
  const start = ((attempt % pool.length) + pool.length) % pool.length;
  const rotated = [...pool.slice(start), ...pool.slice(0, start)];
  const window = rotated.slice(0, Math.min(rotated.length, Math.max(target, Math.min(8, rotated.length))));
  // Fisher–Yates on the window, then take target.
  for (let i = window.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [window[i], window[j]] = [window[j]!, window[i]!];
  }
  const speciesIds = window.slice(0, target);
  return { speciesIds, multipliers: multipliersForCount(speciesIds.length), seed };
}

/** Normalized 0–100% average of round percents. */
export function normalizeUnitPercent(roundPercents: number[]): number {
  if (roundPercents.length === 0) return 0;
  const sum = roundPercents.reduce((acc, value) => acc + value, 0);
  return Math.round(sum / roundPercents.length);
}

export function plateForPercent(percent: number): "bronze" | "silver" | "gold" | null {
  if (percent >= 90) return "gold";
  if (percent >= 70) return "silver";
  if (percent >= 50) return "bronze";
  return null;
}
