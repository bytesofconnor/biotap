export const SPECIES_STATS_MIN_SAMPLE = 5;
export const SPECIES_EXACT_DISTANCE_KM = 250;
export const SPECIES_EXACT_POINTS = 1000;
export const SPECIES_STATS_BATCH_CAP = 5;

export type SpeciesGuessSample = {
  speciesId: string;
  distanceKm: number;
  points?: number;
  percent?: number;
  instinctAsked?: boolean;
  instinctCorrect?: boolean;
};

export type SpeciesStatsCounters = {
  speciesId: string;
  timesGuessed: number;
  totalDistanceKm: number;
  exactCount: number;
  instinctAsked: number;
  instinctCorrect: number;
};

export type SpeciesStatsSummary = {
  speciesId: string;
  timesGuessed: number;
  avgDistanceKm: number;
  exactRate: number;
  instinctRate: number | null;
  ready: boolean;
};

export function emptySpeciesStats(speciesId: string): SpeciesStatsCounters {
  return {
    speciesId,
    timesGuessed: 0,
    totalDistanceKm: 0,
    exactCount: 0,
    instinctAsked: 0,
    instinctCorrect: 0,
  };
}

export function isExactSpeciesGuess(sample: Pick<SpeciesGuessSample, "distanceKm" | "points" | "percent">): boolean {
  if (sample.distanceKm <= SPECIES_EXACT_DISTANCE_KM) return true;
  if ((sample.points ?? 0) >= SPECIES_EXACT_POINTS) return true;
  return (sample.percent ?? 0) >= 95;
}

export function applySpeciesGuess(stats: SpeciesStatsCounters, sample: SpeciesGuessSample): SpeciesStatsCounters {
  const instinctAsked = sample.instinctAsked === true;
  return {
    speciesId: stats.speciesId,
    timesGuessed: stats.timesGuessed + 1,
    totalDistanceKm: stats.totalDistanceKm + Math.max(0, sample.distanceKm),
    exactCount: stats.exactCount + (isExactSpeciesGuess(sample) ? 1 : 0),
    instinctAsked: stats.instinctAsked + (instinctAsked ? 1 : 0),
    instinctCorrect: stats.instinctCorrect + (instinctAsked && sample.instinctCorrect === true ? 1 : 0),
  };
}

export function summarizeSpeciesStats(stats: SpeciesStatsCounters | null | undefined): SpeciesStatsSummary | null {
  if (!stats || stats.timesGuessed < SPECIES_STATS_MIN_SAMPLE) return null;
  const avgDistanceKm = Math.round(stats.totalDistanceKm / stats.timesGuessed);
  const exactRate = Math.round((stats.exactCount / stats.timesGuessed) * 100);
  const instinctRate =
    stats.instinctAsked > 0 ? Math.round((stats.instinctCorrect / stats.instinctAsked) * 100) : null;
  return {
    speciesId: stats.speciesId,
    timesGuessed: stats.timesGuessed,
    avgDistanceKm,
    exactRate,
    instinctRate,
    ready: true,
  };
}

export function formatRevealCommunityCopy(summary: SpeciesStatsSummary | null | undefined): string | null {
  if (!summary?.ready) return null;
  const miss = `Community avg miss ${summary.avgDistanceKm.toLocaleString("en-US")} km`;
  if (summary.instinctRate == null) return miss;
  return `${miss} · ${summary.instinctRate}% nailed the Why Here? clue`;
}

export function formatAtlasFieldRate(summary: SpeciesStatsSummary | null | undefined): string | null {
  if (!summary?.ready) return null;
  return `Community field rate · ${summary.exactRate}% exact`;
}

export function instinctFromWhyHere(outcome: string | undefined): {
  instinctAsked: boolean;
  instinctCorrect: boolean;
} {
  if (outcome === "correct") return { instinctAsked: true, instinctCorrect: true };
  if (outcome === "wrong") return { instinctAsked: true, instinctCorrect: false };
  return { instinctAsked: false, instinctCorrect: false };
}
