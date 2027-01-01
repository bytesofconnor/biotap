import { SPECIMEN_MODELS } from "@/data/specimenModels";
import { WAVE350_SPECIES_IDS } from "@/data/species-wave350";
import { WAVE750_SPECIES_IDS } from "@/data/species-wave750";
import { hasBirdModeRecording } from "@/data/verifiedBirdAudio";
import { pinnedDailySpeciesIds } from "./dailyPins";
import { PUBLISHED_CATALOG_IDS, publishedBirdIds, publishedDailyIds } from "./publishedSchedule";
import { LIVE_SCHEDULE_START, selectScheduledBirdSpecies } from "./speciesSchedule";
import {
  EXPANDED_SCHEDULE_START,
  ILLUSTRATED_SCHEDULE_START,
  illustratedSpeciesPool,
  selectIllustratedDailySpecies,
} from "./illustratedSchedule";
import { DAILY_MULTIPLIERS, totalScore } from "./scoring";
import { formatRunShareText, shareGridForPercents, shareSquareForPercent } from "@/lib/shareText";
import type {
  DailyPuzzle,
  DifficultyTier,
  GameMode,
  RoundGuess,
  RunResult,
  ShareCard,
  Species,
  StreakState,
} from "./types";

export const BIOTAP_EPOCH = "2026-01-01";

/** Birds Mode pool that was already published on and before 2027-01-01. */
export const LEGACY_BIRDS_MODE_IDS = new Set([
  "northern-cardinal",
  "great-horned-owl",
  "common-loon",
  "bald-eagle",
  "superb-lyrebird",
  "kakapo",
  "emperor-penguin",
  "laughing-kookaburra",
  "resplendent-quetzal",
  "sandhill-crane",
  "eurasian-hoopoe",
  "snowy-owl",
  "atlantic-puffin",
  "hoatzin",
  "keel-billed-toucan",
  "andean-cock-of-the-rock",
  "kea",
  "himalayan-monal",
  "kagu",
  "new-caledonian-crow",
  "galapagos-penguin",
  "oilbird",
  "wrybill",
  "namaqua-sandgrouse",
  "bar-tailed-godwit",
]);

export function isIsoDate(date: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

export function parseIsoDate(date: string): Date {
  if (!isIsoDate(date)) {
    throw new Error(`Invalid ISO date: ${date}`);
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)!;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatIsoDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function todayIso(now = new Date()): string {
  return formatIsoDate(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

export function addDays(date: string, days: number): string {
  const parsed = parseIsoDate(date);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return formatIsoDate(parsed);
}

export function daysBetween(start: string, end: string): number {
  const ms = parseIsoDate(end).getTime() - parseIsoDate(start).getTime();
  return Math.round(ms / 86_400_000);
}

export function puzzleNumberForDate(date: string): number {
  return daysBetween(BIOTAP_EPOCH, date) + 1;
}

export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function pickFrom<T>(items: T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)] as T;
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

/**
 * Historical helper: catalog species with a registered interactive 3D model.
 * Live Daily 5 now draws from the full illustrated pool (3D + cutout plates).
 */
export function daily3dSpeciesPool(catalog: Species[]): Species[] {
  return catalog.filter((species) => Boolean(SPECIMEN_MODELS[species.id]));
}

export function dailyIllustratedSpeciesPool(catalog: Species[]): Species[] {
  return illustratedSpeciesPool(catalog);
}

export function selectDailySpeciesLive(
  catalog: Species[],
  date: string,
  mode: "daily" | "birds",
): Species[] {
  if (mode === "daily" && date >= ILLUSTRATED_SCHEDULE_START && illustratedSpeciesPool(catalog).length >= 5) {
    return selectIllustratedDailySpecies(catalog, date);
  }
  let best: Species[] | null = null;
  let bestRealms = 0;
  for (let attempt = 0; attempt < 48; attempt++) {
    const chosen = selectDailySpeciesAttempt(catalog, date, mode, attempt);
    const realms = realmCount(chosen);
    if (realms >= 3) return chosen;
    if (realms > bestRealms) {
      best = chosen;
      bestRealms = realms;
    }
  }
  // A small pool may not cover 3 realms; keep a valid 5-species day.
  if (best && best.length === 5) return best;
  throw new Error(`Could not build a ${mode} puzzle with 3 realms for ${date}`);
}

export function selectDailySpecies(
  catalog: Species[],
  date: string,
  mode: "daily" | "birds",
): Species[] {
  if (mode === "daily") {
    const pinned = pinnedDailySpeciesIds(date);
    if (pinned) {
      const resolved = pinned.map((id) => catalog.find((species) => species.id === id) ?? null);
      if (resolved.every((species): species is Species => Boolean(species))) {
        return resolved;
      }
    }
    const published = publishedDailyIds(date);
    if (published) {
      const resolved = published.map((id) => catalog.find((species) => species.id === id) ?? null);
      if (resolved.every((species): species is Species => Boolean(species))) {
        return resolved;
      }
    }
  }
  if (mode === "birds") {
    const published = publishedBirdIds(date);
    if (published) {
      const resolved = published.map((id) => catalog.find((species) => species.id === id) ?? null);
      if (resolved.every((species): species is Species => Boolean(species))) {
        return resolved;
      }
    }
    if (date >= LIVE_SCHEDULE_START) {
      return selectScheduledBirdSpecies(catalog, date);
    }
  }
  return selectDailySpeciesLive(catalog, date, mode);
}

function realmCount(species: Species[]): number {
  return new Set(species.map((entry) => entry.realm)).size;
}

function selectDailySpeciesAttempt(
  catalog: Species[],
  date: string,
  mode: "daily" | "birds",
  attempt: number,
): Species[] {
  const seed = attempt === 0 ? `${mode}:${date}:biotap-v1` : `${mode}:${date}:biotap-v1:realm${attempt}`;
  const pool =
    mode === "birds"
      ? catalog.filter(
          (species) =>
            species.taxon === "Birds" &&
            hasBirdModeRecording(species.id) &&
            (date >= EXPANDED_SCHEDULE_START || !WAVE350_SPECIES_IDS.has(species.id)) &&
            (date > "2027-01-01" || !WAVE750_SPECIES_IDS.has(species.id)) &&
            (date > "2027-01-01" || PUBLISHED_CATALOG_IDS.has(species.id)) &&
            (date > "2027-01-01" || LEGACY_BIRDS_MODE_IDS.has(species.id)),
        )
      : daily3dSpeciesPool(catalog).filter(
          (species) =>
            (date > "2027-01-01" || PUBLISHED_CATALOG_IDS.has(species.id)) &&
            (date > "2027-01-01" || !WAVE750_SPECIES_IDS.has(species.id)),
        );
  const rng = mulberry32(hashString(seed));
  const chosen: Species[] = [];
  const used = new Set<string>();

  for (let tier = 1; tier <= 5; tier++) {
    const difficulty = tier as DifficultyTier;
    const candidates = pool.filter(
      (species) => species.difficulty === difficulty && !used.has(species.id),
    );
    const fallback = pool.filter((species) => !used.has(species.id));
    const pickPool = candidates.length > 0 ? candidates : fallback;
    if (pickPool.length === 0) {
      throw new Error(`Not enough species to build a ${mode} puzzle for ${date}`);
    }
    const species = pickFrom(shuffle(pickPool, rng), rng);
    chosen.push(species);
    used.add(species.id);
  }

  return chosen;
}

export function buildDailyPuzzle(
  catalog: Species[],
  date: string,
  mode: "daily" | "birds" = "daily",
): DailyPuzzle {
  const species = selectDailySpecies(catalog, date, mode);
  return {
    date,
    puzzleNumber: puzzleNumberForDate(date),
    mode,
    rounds: species.map((entry, index) => ({
      index,
      speciesId: entry.id,
      difficulty: entry.difficulty,
      multiplier: DAILY_MULTIPLIERS[index] ?? 1,
    })),
  };
}

export function priorDates(today: string, count: number): string[] {
  const dates: string[] = [];
  for (let i = 1; i <= count; i++) {
    dates.push(addDays(today, -i));
  }
  return dates;
}

export function applyStreak(previous: StreakState, completedDate: string): StreakState {
  if (previous.lastCompletedDate === completedDate) {
    return previous;
  }
  const yesterday = addDays(completedDate, -1);
  const continued = previous.lastCompletedDate === yesterday;
  const current = continued ? previous.current + 1 : 1;
  return {
    current,
    best: Math.max(previous.best, current),
    lastCompletedDate: completedDate,
  };
}

export function visibleStreak(streak: StreakState, today: string): number {
  if (!streak.lastCompletedDate) return 0;
  if (streak.lastCompletedDate === today || streak.lastCompletedDate === addDays(today, -1)) {
    return streak.current;
  }
  return 0;
}

export function emojiForGuess(guess: RoundGuess): string {
  return shareSquareForPercent(guess.percent);
}

export function formatShareCard(
  result: RunResult,
  options?: { streak?: number; origin?: string },
): ShareCard {
  const modeLabel = result.mode === "birds" ? "Birds" : result.mode === "archive" ? "Archive" : "Daily Globe";
  const grid = shareGridForPercents(result.guesses.map((guess) => guess.percent));
  const title = `Wallacea ${modeLabel} #${result.puzzleNumber}`;
  return { title, grid, text: formatRunShareText(result, options) };
}

export function globalAverageForDate(date: string, mode: GameMode = "daily"): number {
  const rng = mulberry32(hashString(`global-avg:${mode}:${date}`));
  const base = mode === "birds" ? 612 : 648;
  return Math.round(base + rng() * 90);
}

export function globalPerfectsForDate(date: string): number {
  const rng = mulberry32(hashString(`global-perfects:${date}`));
  return Math.round(80 + rng() * 90);
}

export function summarizeRun(guesses: RoundGuess[], maxScore = 1000): {
  totalScore: number;
  perfects: number;
} {
  return {
    totalScore: totalScore(guesses),
    perfects: guesses.filter((guess) => guess.percent >= 95).length,
    maxScore,
  } as { totalScore: number; perfects: number };
}
