import { SPECIMEN_CUTOUTS } from "@/data/specimenCutouts";
import { SPECIMEN_MODELS } from "@/data/specimenModels";
import { WAVE350_SPECIES_IDS } from "@/data/species-wave350";
import { WAVE750_SPECIES_IDS } from "@/data/species-wave750";
import { PUBLISHED_CATALOG_IDS, publishedDailyIds, publishedStoryIds } from "./publishedSchedule";
import { LIVE_SCHEDULE_START, selectScheduledDailySpecies, selectScheduledStorySpecies } from "./speciesSchedule";
import type { Species } from "./types";

function parseIsoDate(date: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new Error(`Invalid ISO date: ${date}`);
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

function formatIsoDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function daysBetween(start: string, end: string): number {
  return Math.round((parseIsoDate(end).getTime() - parseIsoDate(start).getTime()) / 86_400_000);
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** First live day of the illustrated Daily 5 / Field Stories schedule. Earlier archive days stay pinned. */
export const ILLUSTRATED_SCHEDULE_START = "2026-12-27";

/**
 * Wave 350 species join Daily 5 and Field Stories on this date.
 * Illustrated days already published from 2026-12-27 through 2026-12-31 stay on the prior 150-species pool.
 */
export const EXPANDED_SCHEDULE_START = "2027-01-01";

export const DAILY_PICKS = 5;

export function isIllustratedSpecies(species: Species): boolean {
  return Boolean(SPECIMEN_MODELS[species.id] || SPECIMEN_CUTOUTS[species.id] || species.media.model3dUrl || species.media.cutoutUrl);
}

export function illustratedSpeciesPool(catalog: Species[]): Species[] {
  return catalog.filter(isIllustratedSpecies);
}

/** Pool used for a calendar day. Days before the expansion keep the published 150-species schedule. */
export function illustratedSpeciesPoolForDate(catalog: Species[], date: string): Species[] {
  const pool = illustratedSpeciesPool(catalog);
  const published = date <= "2027-01-01" ? pool.filter((species) => PUBLISHED_CATALOG_IDS.has(species.id)) : pool;
  if (date < EXPANDED_SCHEDULE_START) {
    return published.filter((species) => !WAVE350_SPECIES_IDS.has(species.id));
  }
  if (date <= "2027-01-01") {
    return published.filter((species) => !WAVE750_SPECIES_IDS.has(species.id));
  }
  return published;
}

function scheduleStartForDate(date: string): string {
  return date < EXPANDED_SCHEDULE_START ? ILLUSTRATED_SCHEDULE_START : EXPANDED_SCHEDULE_START;
}

/** Days before a species may reappear. Scales as the catalog grows: 150 → 30, 350 → 70, 750 → 150. */
export function noRepeatWindowDays(poolSize: number, picksPerDay = DAILY_PICKS): number {
  const raw = Math.max(1, Math.floor(poolSize / picksPerDay));
  if (poolSize >= 150) return Math.max(30, raw);
  return raw;
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

function biomeKey(species: Species): string {
  return species.biomeCue || species.fieldNote.biome || species.realm;
}

function varietyScore(day: Species[]): number {
  const realms = new Set(day.map((species) => species.realm)).size;
  const taxons = new Set(day.map((species) => species.taxon)).size;
  const biomes = new Set(day.map(biomeKey)).size;
  const difficulties = new Set(day.map((species) => species.difficulty)).size;
  return realms * 12 + taxons * 8 + biomes * 4 + difficulties * 3;
}

function sortByDifficulty(day: Species[]): Species[] {
  return [...day].sort((a, b) => a.difficulty - b.difficulty || a.id.localeCompare(b.id));
}

function pickVariedDay(remaining: Species[], rng: () => number, avoidIds?: Set<string>): Species[] {
  if (remaining.length <= DAILY_PICKS) return sortByDifficulty(remaining.slice(0, DAILY_PICKS));

  let best: Species[] | null = null;
  let bestScore = -1;
  const attempts = Math.min(64, Math.max(16, remaining.length));
  for (let attempt = 0; attempt < attempts; attempt++) {
    const shuffled = shuffle(remaining, rng);
    const preferred = avoidIds ? shuffled.filter((species) => !avoidIds.has(species.id)) : shuffled;
    const pool = preferred.length >= DAILY_PICKS ? preferred : shuffled;
    const chosen: Species[] = [];
    const used = new Set<string>();

    const take = (predicate: (species: Species) => boolean) => {
      const match = pool.find((species) => !used.has(species.id) && predicate(species));
      if (!match) return;
      chosen.push(match);
      used.add(match.id);
    };

    take(() => true);
    take((species) => species.realm !== chosen[0]?.realm);
    take((species) => !chosen.some((entry) => entry.taxon === species.taxon));
    take((species) => !chosen.some((entry) => biomeKey(entry) === biomeKey(species)));
    while (chosen.length < DAILY_PICKS) {
      take(() => true);
    }

    const score = varietyScore(chosen) - (avoidIds ? chosen.filter((species) => avoidIds.has(species.id)).length * 20 : 0);
    if (score > bestScore) {
      best = chosen;
      bestScore = score;
    }
    if (bestScore >= 12 * 4 + 8 * 3 + 4 * 4) break;
  }

  return sortByDifficulty(best ?? remaining.slice(0, DAILY_PICKS));
}

function partitionScore(days: Species[][]): number {
  if (days.length === 0) return 0;
  const scores = days.map(varietyScore);
  const min = Math.min(...scores);
  const total = scores.reduce((sum, score) => sum + score, 0);
  return min * 1000 + total;
}

function improvePartition(days: Species[][], rng: () => number): Species[][] {
  const next = days.map((day) => [...day]);
  let best = partitionScore(next);
  const attempts = Math.min(480, next.length * next.length);
  for (let attempt = 0; attempt < attempts; attempt++) {
    const i = Math.floor(rng() * next.length);
    let j = Math.floor(rng() * next.length);
    if (i === j) j = (j + 1) % next.length;
    const a = Math.floor(rng() * next[i]!.length);
    const b = Math.floor(rng() * next[j]!.length);
    const left = next[i]![a]!;
    const right = next[j]![b]!;
    next[i]![a] = right;
    next[j]![b] = left;
    const score = partitionScore(next);
    if (score > best) {
      next[i] = sortByDifficulty(next[i]!);
      next[j] = sortByDifficulty(next[j]!);
      best = score;
    } else {
      next[i]![a] = left;
      next[j]![b] = right;
    }
  }
  return next.map(sortByDifficulty);
}

type CycleCache = Map<string, Species[][]>;
const cycleCache: CycleCache = new Map();

function cycleKey(channel: string, poolIds: string[]): string {
  return `${channel}:${poolIds.join(",")}`;
}

/**
 * One deterministic partition of the illustrated pool into `windowDays` groups of 5.
 * With 150 species and 5 picks/day, a 30-day no-repeat window forces this partition
 * to repeat: any later day can only reuse the five species that just left the window.
 */
export function buildIllustratedCycle(
  pool: Species[],
  _cycleIndex: number,
  channel: "daily" | "stories",
  avoidBySlot?: Array<Set<string> | undefined>,
): Species[][] {
  const windowDays = noRepeatWindowDays(pool.length);
  const key = cycleKey(`${channel}:${avoidBySlot ? "avoid" : "plain"}`, pool.map((species) => species.id).sort());
  const cached = cycleCache.get(key);
  if (cached) return cached;

  const rng = mulberry32(hashString(`${channel}-partition:biotap-illustrated-v2`));
  let remaining = shuffle([...pool], rng);
  const days: Species[][] = [];

  for (let slot = 0; slot < windowDays; slot++) {
    const daySize = Math.min(DAILY_PICKS, remaining.length);
    if (daySize < DAILY_PICKS) {
      throw new Error(`Illustrated ${channel} pool is too small to fill day ${slot}`);
    }
    const day = pickVariedDay(remaining, rng, avoidBySlot?.[slot]);
    days.push(day);
    const used = new Set(day.map((species) => species.id));
    remaining = remaining.filter((species) => !used.has(species.id));
  }

  const improved = improvePartition(days, rng);
  cycleCache.set(key, improved);
  return improved;
}

export function illustratedCyclePosition(date: string, poolSize: number): { cycleIndex: number; slot: number; windowDays: number } {
  const windowDays = noRepeatWindowDays(poolSize);
  const offset = daysBetween(scheduleStartForDate(date), date);
  const cycleIndex = Math.floor(offset / windowDays);
  const slot = ((offset % windowDays) + windowDays) % windowDays;
  return { cycleIndex, slot, windowDays };
}

function resolvePinnedSpecies(catalog: Species[], ids: string[] | null, date: string, label: string): Species[] | null {
  if (!ids) return null;
  const resolved = ids.map((id) => catalog.find((species) => species.id === id) ?? null);
  if (resolved.every((species): species is Species => Boolean(species))) return resolved;
  throw new Error(`Published ${label} for ${date} references a missing species`);
}

export function selectIllustratedDailySpecies(catalog: Species[], date: string): Species[] {
  const published = resolvePinnedSpecies(catalog, publishedDailyIds(date), date, "Daily 5");
  if (published) return published;
  if (date >= LIVE_SCHEDULE_START) {
    return selectScheduledDailySpecies(catalog, date);
  }
  const pool = illustratedSpeciesPoolForDate(catalog, date);
  if (pool.length < DAILY_PICKS) {
    throw new Error(`Not enough illustrated species to build a Daily 5 for ${date}`);
  }
  const { slot } = illustratedCyclePosition(date, pool.length);
  const cycle = buildIllustratedCycle(pool, 0, "daily");
  const day = cycle[slot];
  if (!day || day.length !== DAILY_PICKS) {
    throw new Error(`Could not build an illustrated Daily 5 for ${date}`);
  }
  return day;
}

export function selectIllustratedFieldStories(catalog: Species[], date: string): Species[] {
  const published = resolvePinnedSpecies(catalog, publishedStoryIds(date), date, "Field Stories");
  if (published) return published;
  if (date >= LIVE_SCHEDULE_START) {
    return selectScheduledStorySpecies(catalog, date);
  }
  const pool = illustratedSpeciesPoolForDate(catalog, date);
  if (pool.length < DAILY_PICKS) {
    throw new Error(`Not enough illustrated species to build Field Stories for ${date}`);
  }
  const { slot } = illustratedCyclePosition(date, pool.length);
  const dailyCycle = buildIllustratedCycle(pool, 0, "daily");
  const avoidBySlot = dailyCycle.map((day) => new Set(day.map((species) => species.id)));
  const storiesCycle = buildIllustratedCycle(pool, 0, "stories", avoidBySlot);
  const day = storiesCycle[slot];
  if (!day || day.length !== DAILY_PICKS) {
    throw new Error(`Could not build illustrated Field Stories for ${date}`);
  }
  return day;
}

export function illustratedDatesInRange(start: string, end: string): string[] {
  const dates: string[] = [];
  let date = start;
  while (date <= end) {
    dates.push(date);
    const parsed = parseIsoDate(date);
    parsed.setUTCDate(parsed.getUTCDate() + 1);
    date = formatIsoDate(parsed);
  }
  return dates;
}
