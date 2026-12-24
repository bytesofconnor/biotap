import { SPECIES_CATALOG } from "@/data";
import { overallMasteryPercent, rankProgress } from "@/domain/atlas";
import { todayIso, visibleStreak } from "@/domain/daily";
import type { AtlasEntry, PlayerStats, RunResult, Species } from "@/domain/types";
import { aggregateRealmMastery, type RealmMasteryRow } from "@/lib/progress/mastery";
import { formatProfileShareText } from "@/lib/shareText";

export const PROFILE_TAXON_GROUPS = [
  "Mammals",
  "Birds",
  "Reptiles",
  "Amphibians",
  "Marine/Other",
] as const;

export type ProfileTaxonGroup = (typeof PROFILE_TAXON_GROUPS)[number];

const AMPHIBIAN_ORDERS = new Set(["Anura", "Caudata", "Urodela", "Gymnophiona", "Apoda"]);

export type ProfileMetric = {
  value: number | null;
  display: string;
};

export type TaxonMasteryRow = {
  group: ProfileTaxonGroup;
  discovered: number;
  total: number;
  avgAccuracy: number | null;
};

export type DailyScorePoint = {
  date: string;
  score: number;
};

export type FieldHighlight = {
  speciesId: string;
  commonName: string;
  detail: string;
};

export type NaturalistProfile = {
  career: ReturnType<typeof rankProgress>;
  currentStreak: number;
  longestStreak: number;
  speciesFound: number;
  speciesTotal: number;
  expeditions: number;
  averageDailyScore: ProfileMetric;
  bestDailyScore: ProfileMetric;
  averagePinKm: ProfileMetric;
  medianPinKm: ProfileMetric;
  bullseyeCount: ProfileMetric;
  dailyTrend: DailyScorePoint[];
  realms: RealmMasteryRow[];
  strongestRealm: RealmMasteryRow | null;
  nextFrontier: RealmMasteryRow;
  taxa: TaxonMasteryRow[];
  bestPin: FieldHighlight | null;
  toughestSpecies: FieldHighlight | null;
  recentRuns: RunResult[];
  hasPlays: boolean;
};

function metric(value: number | null, format: (value: number) => string, empty = "No plays yet"): ProfileMetric {
  if (value === null || !Number.isFinite(value)) {
    return { value: null, display: empty };
  }
  return { value, display: format(value) };
}

function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] ?? null;
  const left = sorted[mid - 1];
  const right = sorted[mid];
  if (left === undefined || right === undefined) return null;
  return (left + right) / 2;
}

export function profileTaxonGroup(species: Species): ProfileTaxonGroup {
  if (species.taxon === "Mammals") return "Mammals";
  if (species.taxon === "Birds") return "Birds";
  if (species.taxon === "Marine & Plants") return "Marine/Other";
  if (AMPHIBIAN_ORDERS.has(species.fieldNote.order)) return "Amphibians";
  return "Reptiles";
}

function masteryRatio(row: { discovered: number; total: number }): number {
  return row.total === 0 ? 0 : row.discovered / row.total;
}

export function strongestRealm(rows: RealmMasteryRow[]): RealmMasteryRow | null {
  const scored = rows.filter((row) => row.discovered > 0);
  if (scored.length === 0) return null;
  return scored.reduce((best, row) => {
    const rowRatio = masteryRatio(row);
    const bestRatio = masteryRatio(best);
    if (rowRatio > bestRatio) return row;
    if (rowRatio === bestRatio && (row.avgAccuracy ?? -1) > (best.avgAccuracy ?? -1)) return row;
    return best;
  });
}

export function nextFrontierRealm(rows: RealmMasteryRow[]): RealmMasteryRow {
  return rows.reduce((worst, row) => {
    const rowRatio = masteryRatio(row);
    const worstRatio = masteryRatio(worst);
    if (rowRatio < worstRatio) return row;
    if (rowRatio === worstRatio && (row.avgAccuracy ?? 0) < (worst.avgAccuracy ?? 0)) return row;
    return worst;
  });
}

function speciesName(speciesId: string): string {
  return SPECIES_CATALOG.find((species) => species.id === speciesId)?.commonName ?? speciesId;
}

export function buildNaturalistProfile(
  runs: RunResult[],
  atlas: AtlasEntry[],
  stats: PlayerStats,
  today = todayIso(),
  catalog: Species[] = SPECIES_CATALOG,
): NaturalistProfile {
  const mastery = overallMasteryPercent(catalog, atlas);
  const career = rankProgress(atlas.length, mastery);
  const dailyRuns = runs.filter((run) => run.mode === "daily" || run.mode === "archive");
  const guesses = runs.flatMap((run) => run.guesses);
  const distances = guesses.map((guess) => guess.distanceKm);
  const bullseyes = guesses.filter((guess) => guess.distanceKm <= 250 || guess.percent >= 90).length;
  const realms = aggregateRealmMastery(catalog, atlas);
  const discovered = new Map(atlas.map((entry) => [entry.speciesId, entry]));

  const taxa = PROFILE_TAXON_GROUPS.map((group) => {
    const members = catalog.filter((species) => profileTaxonGroup(species) === group);
    const found = members.filter((species) => discovered.has(species.id));
    const avgAccuracy =
      found.length === 0
        ? null
        : Math.round(found.reduce((sum, species) => sum + (discovered.get(species.id)?.bestPercent ?? 0), 0) / found.length);
    return {
      group,
      discovered: found.length,
      total: members.length,
      avgAccuracy,
    };
  });

  let bestPinGuess: { speciesId: string; distanceKm: number } | null = null;
  for (const guess of guesses) {
    if (!bestPinGuess || guess.distanceKm < bestPinGuess.distanceKm) {
      bestPinGuess = { speciesId: guess.speciesId, distanceKm: guess.distanceKm };
    }
  }
  const bestPin: FieldHighlight | null = bestPinGuess
    ? {
        speciesId: bestPinGuess.speciesId,
        commonName: speciesName(bestPinGuess.speciesId),
        detail: `${Math.round(bestPinGuess.distanceKm)} km`,
      }
    : null;

  let toughestEntry: AtlasEntry | null = null;
  for (const entry of atlas) {
    if (!toughestEntry || entry.bestPercent < toughestEntry.bestPercent) {
      toughestEntry = entry;
    }
  }
  const toughestSpecies: FieldHighlight | null = toughestEntry
    ? {
        speciesId: toughestEntry.speciesId,
        commonName: speciesName(toughestEntry.speciesId),
        detail: `${toughestEntry.bestPercent}%`,
      }
    : null;

  const dailyTrend = [...dailyRuns]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14)
    .map((run) => ({ date: run.date, score: run.totalScore }));

  const averageDaily = mean(dailyRuns.map((run) => run.totalScore));
  const bestDaily = dailyRuns.length === 0 && stats.bestDailyScore <= 0 ? null : Math.max(stats.bestDailyScore, ...dailyRuns.map((run) => run.totalScore), 0);

  return {
    career,
    currentStreak: visibleStreak(stats.streak, today),
    longestStreak: stats.streak.best,
    speciesFound: atlas.length,
    speciesTotal: catalog.length,
    expeditions: stats.totalRuns || runs.length,
    averageDailyScore: metric(averageDaily === null ? null : Math.round(averageDaily), (value) => String(value)),
    bestDailyScore: metric(bestDaily === null || bestDaily <= 0 ? null : bestDaily, (value) => String(value), "—"),
    averagePinKm: metric(mean(distances) === null ? null : Math.round(mean(distances) as number), (value) => `${value} km`),
    medianPinKm: metric(median(distances) === null ? null : Math.round(median(distances) as number), (value) => `${value} km`),
    bullseyeCount: metric(guesses.length === 0 ? null : bullseyes, (value) => String(value)),
    dailyTrend,
    realms,
    strongestRealm: strongestRealm(realms),
    nextFrontier: nextFrontierRealm(realms),
    taxa,
    bestPin,
    toughestSpecies,
    recentRuns: runs.slice(0, 8),
    hasPlays: runs.length > 0,
  };
}

export function formatProfileShare(input: {
  displayName: string;
  profile: NaturalistProfile;
  origin?: string;
}): string {
  const { displayName, profile } = input;
  return formatProfileShareText({
    displayName,
    rankTitle: profile.career.current.title,
    currentStreak: profile.currentStreak,
    longestStreak: profile.longestStreak,
    bestDaily: profile.bestDailyScore.display,
    speciesFound: profile.speciesFound,
    speciesTotal: profile.speciesTotal,
    strongestRealm: profile.strongestRealm?.label ?? "None yet",
    origin: input.origin,
  });
}
