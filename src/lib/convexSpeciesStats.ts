import {
  SPECIES_STATS_BATCH_CAP,
  formatAtlasFieldRate,
  formatRevealCommunityCopy,
  type SpeciesStatsSummary,
} from "@/domain/speciesStats";
import { liveConvexReadable } from "@/lib/convexLive";

export type PublicSpeciesStats = {
  speciesId: string;
  timesGuessed: number;
  avgDistanceKm: number | null;
  exactRate: number | null;
  instinctRate: number | null;
  ready: boolean;
};

const EMPTY: PublicSpeciesStats[] = [];

function asSummary(row: PublicSpeciesStats): SpeciesStatsSummary | null {
  if (!row.ready || row.avgDistanceKm == null || row.exactRate == null) return null;
  return {
    speciesId: row.speciesId,
    timesGuessed: row.timesGuessed,
    avgDistanceKm: row.avgDistanceKm,
    exactRate: row.exactRate,
    instinctRate: row.instinctRate,
    ready: true,
  };
}

export function revealCopyForStats(row: PublicSpeciesStats | null | undefined): string | null {
  return formatRevealCommunityCopy(row ? asSummary(row) : null);
}

export function atlasChipForStats(row: PublicSpeciesStats | null | undefined): string | null {
  return formatAtlasFieldRate(row ? asSummary(row) : null);
}

export async function fetchSpeciesStats(speciesIds: string[]): Promise<PublicSpeciesStats[]> {
  if (!liveConvexReadable()) return EMPTY;
  const unique = [...new Set(speciesIds.filter(Boolean))].slice(0, SPECIES_STATS_BATCH_CAP);
  if (unique.length === 0) return EMPTY;
  try {
    const params = new URLSearchParams();
    if (unique.length === 1) params.set("speciesId", unique[0]!);
    else params.set("speciesIds", unique.join(","));
    const response = await fetch(`/api/biotap/species-stats?${params.toString()}`);
    if (!response.ok) return EMPTY;
    const payload = (await response.json()) as { live?: boolean; stats?: PublicSpeciesStats[] };
    if (!payload.live || !Array.isArray(payload.stats)) return EMPTY;
    return payload.stats;
  } catch {
    return EMPTY;
  }
}
