import { PRACTICE_PACKS, type PackSlug } from "@/content/practicePacks";
import { SPECIMEN_CUTOUTS } from "@/data/specimenCutouts";
import { SPECIMEN_MODELS } from "@/data/specimenModels";
import { hasBirdModeRecording } from "@/data/verifiedBirdAudio";
import { WAVE350_SPECIES_IDS } from "@/data/wave350Ids";
import { WAVE750_SPECIES_IDS } from "@/data/wave750Ids";
import scheduleHistory from "@/data/scheduleHistory.json";
import { CONNECTIONS_PUZZLES, speciesIdsForPuzzle, type ConnectionsPuzzle } from "./connections";
import { COUSINS_PAIRS, type CousinsPair } from "./cousinsOrTwins";
import {
  PUBLISHED_SCHEDULE_THROUGH,
  isPublishedScheduleDate,
  publishedCatalogFilter,
} from "./publishedSchedule";
import {
  TRANSECT_ROUNDS,
  dailyTransectHasSpread,
  dailyTransectSpeciesPool,
  zoneForMeters,
  type TransectBucket,
  type TransectSpecies,
} from "./transectPool";
import { packPool } from "@/lib/packs/selectPackRounds";
import type { Species } from "./types";

export const LIVE_SCHEDULE_START = "2027-01-02";
export const CROSS_GAME_WINDOW_DAYS = 7;
export const OWNER_POOL_FLOOR = 150;
export const OWNER_WINDOW_FLOOR = 30;
export const DAILY_PICKS = 5;

type HistoryDay = {
  daily: string[];
  birds: string[];
  stories: string[];
  transect: string[];
  cousins: string[];
  connections: string;
};

const SCHEDULE_HISTORY = scheduleHistory as {
  from: string;
  through: string;
  days: Record<string, HistoryDay>;
};

export type HeadlineGame =
  | "daily"
  | "birds"
  | "stories"
  | "transect"
  | "cousins"
  | "connections";

export type ScheduledDay = {
  date: string;
  daily: string[];
  birds: string[];
  stories: string[];
  transect: string[];
  cousins: string[];
  connections: string;
  packs: Record<PackSlug, string[]>;
};

type UsageMap = Map<string, string>;

type ScheduleState = {
  fingerprint: string;
  builtThrough: string;
  days: Map<string, ScheduledDay>;
  lastGameUse: Map<string, UsageMap>;
  lastAnyUse: UsageMap;
  lastPairUse: UsageMap;
  lastBoardUse: UsageMap;
  introduced: Set<string>;
};

const HEADLINE_GAMES: HeadlineGame[] = ["daily", "birds", "stories", "transect", "cousins", "connections"];
let cousinsById: Map<string, CousinsPair> | null = null;
let connectionsById: Map<string, ConnectionsPuzzle> | null = null;

function cousinPair(id: string): CousinsPair | undefined {
  if (!cousinsById) cousinsById = new Map(COUSINS_PAIRS.map((pair) => [pair.id, pair]));
  return cousinsById.get(id);
}

function connectionsPuzzle(id: string): ConnectionsPuzzle | undefined {
  if (!connectionsById) connectionsById = new Map(CONNECTIONS_PUZZLES.map((puzzle) => [puzzle.id, puzzle]));
  return connectionsById.get(id);
}

let cache: ScheduleState | null = null;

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

export function addScheduleDays(date: string, days: number): string {
  const parsed = parseIsoDate(date);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return formatIsoDate(parsed);
}

const DAY_MS = 86_400_000;
const dayNumbers = new Map<string, number>();

function dayNumber(date: string): number {
  const cached = dayNumbers.get(date);
  if (cached !== undefined) return cached;
  const value = parseIsoDate(date).getTime() / DAY_MS;
  dayNumbers.set(date, value);
  return value;
}

export function scheduleDaysBetween(start: string, end: string): number {
  return dayNumber(end) - dayNumber(start);
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Days before a species may reappear in the same game. Scales with the eligible pool. */
export function noRepeatWindowDays(poolSize: number, picksPerDay = DAILY_PICKS): number {
  const raw = Math.max(1, Math.floor(poolSize / Math.max(1, picksPerDay)));
  if (poolSize >= OWNER_POOL_FLOOR) return Math.max(OWNER_WINDOW_FLOOR, raw);
  return raw;
}

function biomeKey(species: Species): string {
  return species.biomeCue || species.fieldNote.biome || species.realm;
}

function sortByDifficulty(species: Species[]): Species[] {
  return [...species].sort((a, b) => a.difficulty - b.difficulty || a.id.localeCompare(b.id));
}

let fingerprintCatalog: Species[] | null = null;
let fingerprintValue = "";

function catalogFingerprint(catalog: Species[]): string {
  if (catalog === fingerprintCatalog) return fingerprintValue;
  fingerprintValue = catalog
    .map((species) => species.id)
    .sort()
    .join(",");
  fingerprintCatalog = catalog;
  return fingerprintValue;
}

function emptyState(fingerprint: string): ScheduleState {
  return {
    fingerprint,
    builtThrough: "",
    days: new Map(),
    lastGameUse: new Map(),
    lastAnyUse: new Map(),
    lastPairUse: new Map(),
    lastBoardUse: new Map(),
    introduced: new Set(),
  };
}

function gameKey(game: string): string {
  return game;
}

function packGameKey(slug: string): string {
  return `pack:${slug}`;
}

function markUse(state: ScheduleState, game: string, date: string, ids: string[]): void {
  const key = gameKey(game);
  let usage = state.lastGameUse.get(key);
  if (!usage) {
    usage = new Map();
    state.lastGameUse.set(key, usage);
  }
  for (const id of ids) {
    usage.set(id, date);
    state.lastAnyUse.set(id, date);
    state.introduced.add(id);
  }
}

function daysSince(last: string | undefined, date: string): number {
  if (!last) return 999;
  return scheduleDaysBetween(last, date);
}

function usedWithin(last: string | undefined, date: string, windowDays: number): boolean {
  if (!last) return false;
  return scheduleDaysBetween(last, date) < windowDays;
}

function headlineIdsOnDate(day: ScheduledDay | undefined, catalogById: Map<string, Species>): string[] {
  if (!day) return [];
  const cousinSpecies = day.cousins.flatMap((pairId) => {
    const pair = cousinPair(pairId);
    return pair ? [pair.leftId, pair.rightId] : [];
  });
  const connections = connectionsPuzzle(day.connections);
  return [
    ...day.daily,
    ...day.birds,
    ...day.stories,
    ...day.transect,
    ...cousinSpecies,
    ...(connections ? speciesIdsForPuzzle(connections) : []),
  ].filter((id) => catalogById.has(id) || true);
}

function todayHeadlineIds(state: ScheduleState, date: string, exceptGame: string): Set<string> {
  const ids = new Set<string>();
  const day = state.days.get(date);
  if (!day) return ids;
  if (exceptGame !== "daily") for (const id of day.daily) ids.add(id);
  if (exceptGame !== "birds") for (const id of day.birds) ids.add(id);
  if (exceptGame !== "stories") for (const id of day.stories) ids.add(id);
  if (exceptGame !== "transect") for (const id of day.transect) ids.add(id);
  if (exceptGame !== "cousins") {
    for (const pairId of day.cousins) {
      const pair = cousinPair(pairId);
      if (pair) {
        ids.add(pair.leftId);
        ids.add(pair.rightId);
      }
    }
  }
  if (exceptGame !== "connections") {
    const puzzle = connectionsPuzzle(day.connections);
    if (puzzle) for (const id of speciesIdsForPuzzle(puzzle)) ids.add(id);
  }
  return ids;
}

function recentHeadlineIds(state: ScheduleState, date: string, windowDays: number, exceptGame: string): Set<string> {
  const ids = new Set<string>();
  for (let offset = 0; offset < windowDays; offset++) {
    const prior = addScheduleDays(date, -offset);
    if (prior === date && offset === 0) {
      for (const id of todayHeadlineIds(state, date, exceptGame)) ids.add(id);
      continue;
    }
    const day = state.days.get(prior);
    if (!day) continue;
    for (const id of headlineIdsOnDate(day, new Map())) ids.add(id);
  }
  return ids;
}

function speciesScore(
  species: Species,
  opts: {
    date: string;
    game: string;
    chosen: Species[];
    state: ScheduleState;
    newCap: number;
    newCount: number;
    seenCandidates: number;
    crossGame: boolean;
    todayBlocked: Set<string>;
    recentBlocked: Set<string>;
    attempt?: number;
  },
): number {
  const gameUse = opts.state.lastGameUse.get(opts.game)?.get(species.id);
  const anyUse = opts.state.lastAnyUse.get(species.id);
  let score = daysSince(gameUse, opts.date) * 12 + daysSince(anyUse, opts.date) * 4;
  if (opts.todayBlocked.has(species.id)) score -= 800;
  if (opts.crossGame && opts.recentBlocked.has(species.id)) score -= 90;
  const isNew = !opts.state.introduced.has(species.id);
  if (isNew) {
    if (opts.seenCandidates >= opts.chosen.length + 3 && opts.newCount >= opts.newCap) score -= 240;
    else score += 18;
  }
  if (!opts.chosen.some((entry) => entry.realm === species.realm)) score += 46;
  if (!opts.chosen.some((entry) => entry.taxon === species.taxon)) score += 28;
  if (!opts.chosen.some((entry) => biomeKey(entry) === biomeKey(species))) score += 14;
  score += hashString(`${opts.game}:${opts.date}:${opts.attempt ?? 0}:${species.id}:wallacea-2027`) % 9;
  return score;
}

function eligibleForGame(
  pool: Species[],
  state: ScheduleState,
  game: string,
  date: string,
  windowDays: number,
): Species[] {
  const usage = state.lastGameUse.get(game);
  return pool.filter((species) => !usedWithin(usage?.get(species.id), date, windowDays));
}

function relaxWindowPool(
  pool: Species[],
  state: ScheduleState,
  game: string,
  date: string,
  windowDays: number,
  picks: number,
): Species[] {
  let window = windowDays;
  let eligible = eligibleForGame(pool, state, game, date, window);
  while (eligible.length < picks && window > 1) {
    window -= 1;
    eligible = eligibleForGame(pool, state, game, date, window);
  }
  return eligible.length >= picks ? eligible : pool;
}

function pickVariedSpecies(
  pool: Species[],
  picks: number,
  opts: {
    date: string;
    game: string;
    state: ScheduleState;
    windowDays: number;
    newCap: number;
    crossGame: boolean;
    catalogById: Map<string, Species>;
    hardAvoid?: Set<string>;
    attempt?: number;
  },
): Species[] {
  let candidates = relaxWindowPool(pool, opts.state, opts.game, opts.date, opts.windowDays, picks);
  const todayBlocked = todayHeadlineIds(opts.state, opts.date, opts.game);
  if (opts.hardAvoid) for (const id of opts.hardAvoid) todayBlocked.add(id);
  const unblocked = candidates.filter((species) => !todayBlocked.has(species.id));
  if (unblocked.length >= picks) candidates = unblocked;
  const recentBlocked = opts.crossGame
    ? recentHeadlineIds(opts.state, opts.date, CROSS_GAME_WINDOW_DAYS, opts.game)
    : new Set<string>();
  const chosen: Species[] = [];
  const used = new Set<string>();
  const seenCandidates = candidates.filter((species) => opts.state.introduced.has(species.id)).length;

  while (chosen.length < picks) {
    let best: Species | null = null;
    let bestScore = -Infinity;
    const newCount = chosen.filter((species) => !opts.state.introduced.has(species.id)).length;
    for (const species of candidates) {
      if (used.has(species.id)) continue;
      const score = speciesScore(species, {
        date: opts.date,
        game: opts.game,
        chosen,
        state: opts.state,
        newCap: opts.newCap,
        newCount,
        seenCandidates,
        crossGame: opts.crossGame,
        todayBlocked,
        recentBlocked,
        attempt: opts.attempt,
      });
      if (score > bestScore) {
        best = species;
        bestScore = score;
      }
    }
    if (!best) break;
    chosen.push(best);
    used.add(best.id);
  }

  if (chosen.length < picks) {
    throw new Error(`Could not fill ${opts.game} for ${opts.date}`);
  }
  return repairRealmSpread(chosen, candidates, 3);
}

function repairRealmSpread(chosen: Species[], candidates: Species[], minRealms: number): Species[] {
  const next = [...chosen];
  const used = new Set(next.map((species) => species.id));
  while (new Set(next.map((species) => species.realm)).size < minRealms) {
    const realms = new Set(next.map((species) => species.realm));
    const replacement = candidates.find((species) => !used.has(species.id) && !realms.has(species.realm));
    if (!replacement) break;
    const counts = new Map<string, number>();
    for (const species of next) counts.set(species.realm, (counts.get(species.realm) ?? 0) + 1);
    const replaceAt = next.findIndex((species) => (counts.get(species.realm) ?? 0) > 1);
    if (replaceAt < 0) break;
    used.delete(next[replaceAt]!.id);
    next[replaceAt] = replacement;
    used.add(replacement.id);
  }
  return next;
}

function birdsPool(catalog: Species[], date: string): Species[] {
  return publishedCatalogFilter(
    catalog.filter(
      (species) =>
        species.taxon === "Birds" &&
        hasBirdModeRecording(species.id) &&
        (date >= "2027-01-01" || !WAVE350_SPECIES_IDS.has(species.id)) &&
        (date > "2027-01-01" || !WAVE750_SPECIES_IDS.has(species.id)),
    ),
    date,
  );
}

function isIllustratedSpecies(species: Species): boolean {
  return Boolean(SPECIMEN_MODELS[species.id] || SPECIMEN_CUTOUTS[species.id] || species.media.model3dUrl || species.media.cutoutUrl);
}

function dailyPool(catalog: Species[], date: string): Species[] {
  const pool = catalog.filter(isIllustratedSpecies);
  if (date < "2027-01-01") {
    return publishedCatalogFilter(
      pool.filter((species) => !WAVE350_SPECIES_IDS.has(species.id) && !WAVE750_SPECIES_IDS.has(species.id)),
      date,
    );
  }
  if (date <= "2027-01-01") {
    return pool.filter((species) => !WAVE750_SPECIES_IDS.has(species.id));
  }
  return pool;
}

function transectPool(): TransectSpecies[] {
  return dailyTransectSpeciesPool();
}

function cousinsSpeciesIds(pairs: CousinsPair[]): string[] {
  return pairs.flatMap((pair) => [pair.leftId, pair.rightId]);
}

function pickCousinsPairs(date: string, state: ScheduleState, catalogById: Map<string, Species>): CousinsPair[] {
  const pairWindow = noRepeatWindowDays(COUSINS_PAIRS.length, 5);
  const speciesWindow = noRepeatWindowDays(new Set(cousinsSpeciesIds(COUSINS_PAIRS)).size, 10);
  const cousinsFirst = hashString(`cousins-balance:${date}`) % 2 === 0;
  const cousinsCount = cousinsFirst ? 3 : 2;
  const twinsCount = 5 - cousinsCount;
  const todayBlocked = todayHeadlineIds(state, date, "cousins");
  const recentBlocked = recentHeadlineIds(state, date, CROSS_GAME_WINDOW_DAYS, "cousins");

  const ranked = COUSINS_PAIRS.map((pair) => {
    let value = daysSince(state.lastPairUse.get(pair.id), date) * 14;
    for (const id of [pair.leftId, pair.rightId]) {
      value += daysSince(state.lastGameUse.get("cousins")?.get(id), date) * 6;
      if (todayBlocked.has(id)) value -= 120;
      if (recentBlocked.has(id)) value -= 20;
      if (usedWithin(state.lastGameUse.get("cousins")?.get(id), date, speciesWindow)) value -= 80;
    }
    if (usedWithin(state.lastPairUse.get(pair.id), date, pairWindow)) value -= 200;
    value += hashString(`cousins:${date}:${pair.id}`) % 7;
    return { pair, value };
  })
    .sort((a, b) => b.value - a.value || a.pair.id.localeCompare(b.pair.id))
    .map((entry) => entry.pair);

  const chosen: CousinsPair[] = [];
  const usedSpecies = new Set<string>();
  const speciesFresh = (pair: CousinsPair, windowDays = speciesWindow) =>
    !usedWithin(state.lastGameUse.get("cousins")?.get(pair.leftId), date, windowDays) &&
    !usedWithin(state.lastGameUse.get("cousins")?.get(pair.rightId), date, windowDays);
  const pairFresh = (pair: CousinsPair) => !usedWithin(state.lastPairUse.get(pair.id), date, pairWindow);
  const take = (answer: CousinsPair["answer"] | null, count: number, windowDays: number, requirePairFresh: boolean) => {
    for (const pair of ranked) {
      if (chosen.length >= 5) break;
      if (answer && chosen.filter((entry) => entry.answer === answer).length >= count) break;
      if (answer && pair.answer !== answer) continue;
      if (chosen.some((entry) => entry.id === pair.id)) continue;
      if (usedSpecies.has(pair.leftId) || usedSpecies.has(pair.rightId)) continue;
      if (!speciesFresh(pair, windowDays)) continue;
      if (requirePairFresh && !pairFresh(pair)) continue;
      chosen.push(pair);
      usedSpecies.add(pair.leftId);
      usedSpecies.add(pair.rightId);
    }
  };
  take("cousins", cousinsCount, speciesWindow, true);
  take("twins", twinsCount, speciesWindow, true);
  take(null, 5, speciesWindow, true);
  take(null, 5, Math.max(3, speciesWindow - 2), false);
  take(null, 5, 2, false);
  take(null, 5, 1, false);
  if (chosen.length !== 5) {
    throw new Error(`Could not build Relatives or Lookalikes for ${date}`);
  }
  void catalogById;
  return chosen;
}

function pickConnectionsBoard(date: string, state: ScheduleState): ConnectionsPuzzle {
  const boardWindow = Math.max(1, CONNECTIONS_PUZZLES.length);
  const uniqueSpecies = new Set(CONNECTIONS_PUZZLES.flatMap((puzzle) => speciesIdsForPuzzle(puzzle))).size;
  const speciesWindow = noRepeatWindowDays(uniqueSpecies, 9);
  const todayBlocked = todayHeadlineIds(state, date, "connections");
  const recentBlocked = recentHeadlineIds(state, date, CROSS_GAME_WINDOW_DAYS, "connections");

  const spacedBoards = CONNECTIONS_PUZZLES.filter((puzzle) =>
    speciesIdsForPuzzle(puzzle).every(
      (id) => !usedWithin(state.lastGameUse.get("connections")?.get(id), date, Math.min(speciesWindow, 20)),
    ),
  );
  const relaxedBoards = CONNECTIONS_PUZZLES.filter((puzzle) =>
    speciesIdsForPuzzle(puzzle).every((id) => !usedWithin(state.lastGameUse.get("connections")?.get(id), date, 7)),
  );
  const boardPool = spacedBoards.length > 0 ? spacedBoards : relaxedBoards.length > 0 ? relaxedBoards : [...CONNECTIONS_PUZZLES];
  let best: ConnectionsPuzzle | null = null;
  let bestScore = -Infinity;
  for (const puzzle of boardPool) {
    const ids = speciesIdsForPuzzle(puzzle);
    const lastBoard = state.lastBoardUse.get(puzzle.id);
    let score = daysSince(lastBoard, date) * 20;
    if (lastBoard && lastBoard >= LIVE_SCHEDULE_START && usedWithin(lastBoard, date, boardWindow)) score -= 300;
    let minSpeciesGap = 999;
    for (const id of ids) {
      const gap = daysSince(state.lastGameUse.get("connections")?.get(id), date);
      minSpeciesGap = Math.min(minSpeciesGap, gap);
      score += gap * 3;
      if (usedWithin(state.lastGameUse.get("connections")?.get(id), date, speciesWindow)) score -= 40;
      if (todayBlocked.has(id)) score -= 80;
      if (recentBlocked.has(id)) score -= 10;
    }
    score += minSpeciesGap * 25;
    score += hashString(`connections:${date}:${puzzle.id}`) % 5;
    if (score > bestScore) {
      best = puzzle;
      bestScore = score;
    }
  }
  if (!best) throw new Error(`Could not build BioConnections for ${date}`);
  return best;
}

function combinations<T>(items: T[], count: number): T[][] {
  const out: T[][] = [];
  const walk = (start: number, chosen: T[]) => {
    if (chosen.length === count) {
      out.push([...chosen]);
      return;
    }
    for (let i = start; i < items.length; i++) {
      chosen.push(items[i]!);
      walk(i + 1, chosen);
      chosen.pop();
    }
  };
  walk(0, []);
  return out;
}

function eligibleTransectBucket(
  entries: TransectSpecies[],
  state: ScheduleState,
  date: string,
  windowDays: number,
): TransectSpecies[] {
  const usage = state.lastGameUse.get("transect");
  const eligible = entries.filter((entry) => !usedWithin(usage?.get(entry.speciesId), date, windowDays));
  return eligible.length > 0 ? eligible : entries;
}

function pickTransect(date: string, state: ScheduleState, catalogById: Map<string, Species>): TransectSpecies[] {
  const pool = transectPool();
  const byBucket = (bucket: TransectBucket) => pool.filter((entry) => entry.bucket === bucket);
  const marineWindow = noRepeatWindowDays(byBucket("marine").length, 2);
  const lowlandWindow = noRepeatWindowDays(byBucket("lowland").length, 1);
  const mountainWindow = noRepeatWindowDays(byBucket("mountain").length, 2);
  const todayBlocked = todayHeadlineIds(state, date, "transect");

  const expandForSpread = (eligible: TransectSpecies[], bucket: TransectBucket, need: number) => {
    const next = [...eligible];
    const ids = new Set(next.map((entry) => entry.speciesId));
    const rest = byBucket(bucket)
      .filter((entry) => !ids.has(entry.speciesId))
      .sort(
        (a, b) =>
          daysSince(state.lastGameUse.get("transect")?.get(b.speciesId), date) -
            daysSince(state.lastGameUse.get("transect")?.get(a.speciesId), date) ||
          a.speciesId.localeCompare(b.speciesId),
      );
    for (const entry of rest) {
      if (next.length >= Math.max(need, 4) && new Set(next.map((item) => zoneForMeters(item.sweetSpotMeters).id)).size >= 3) {
        break;
      }
      next.push(entry);
    }
    return next.length >= need ? next : byBucket(bucket);
  };

  const search = (relax: number) => {
    const marineNeed = 2;
    const lowlandNeed = 1;
    const mountainNeed = 2;
    let marine = eligibleTransectBucket(byBucket("marine"), state, date, Math.max(1, marineWindow - relax));
    let lowland = eligibleTransectBucket(byBucket("lowland"), state, date, Math.max(1, lowlandWindow - relax));
    let mountain = eligibleTransectBucket(byBucket("mountain"), state, date, Math.max(1, mountainWindow - relax));
    if (marine.length < marineNeed) marine = expandForSpread(marine, "marine", marineNeed);
    if (lowland.length < lowlandNeed) lowland = expandForSpread(lowland, "lowland", lowlandNeed);
    if (mountain.length < mountainNeed) mountain = expandForSpread(mountain, "mountain", mountainNeed);

    const consider = (
      marinePool: TransectSpecies[],
      lowlandPool: TransectSpecies[],
      mountainPool: TransectSpecies[],
      minGap = 1,
    ) => {
      let best: TransectSpecies[] | null = null;
      let bestScore = -Infinity;
      for (const marinePick of combinations(marinePool, Math.min(2, marinePool.length))) {
        if (marinePick.length < 2) continue;
        for (const lowlandPick of combinations(lowlandPool, Math.min(1, lowlandPool.length))) {
          if (lowlandPick.length < 1) continue;
          for (const mountainPick of combinations(mountainPool, Math.min(2, mountainPool.length))) {
            if (mountainPick.length < 2) continue;
            const chosen = [...marinePick, ...lowlandPick, ...mountainPick];
            if (new Set(chosen.map((entry) => entry.speciesId)).size !== TRANSECT_ROUNDS) continue;
            if (!dailyTransectHasSpread(chosen)) continue;
            if (chosen.some((entry) => daysSince(state.lastGameUse.get("transect")?.get(entry.speciesId), date) < minGap)) {
              continue;
            }
            let score = 0;
            for (const entry of chosen) {
              const gap = daysSince(state.lastGameUse.get("transect")?.get(entry.speciesId), date);
              score += gap * 8;
              score += daysSince(state.lastAnyUse.get(entry.speciesId), date);
              if (todayBlocked.has(entry.speciesId)) score -= 30;
              if (gap < marineWindow && entry.bucket === "marine") score -= 40;
              score += hashString(`transect:${date}:${entry.speciesId}`) % 5;
            }
            const realms = new Set(
              chosen.map((entry) => catalogById.get(entry.speciesId)?.realm).filter(Boolean),
            ).size;
            score += realms * 6;
            if (score > bestScore) {
              best = chosen;
              bestScore = score;
            }
          }
        }
      }
      return best;
    };

    const direct = consider(marine, lowland, mountain, Math.min(marineWindow, mountainWindow, lowlandWindow));
    if (direct) return direct;
    const expanded = consider(
      expandForSpread(marine, "marine", marineNeed),
      expandForSpread(lowland, "lowland", lowlandNeed),
      expandForSpread(mountain, "mountain", mountainNeed),
      Math.min(marineWindow, mountainWindow, lowlandWindow),
    );
    if (expanded) return expanded;
    return consider(
      expandForSpread(marine, "marine", marineNeed),
      expandForSpread(lowland, "lowland", lowlandNeed),
      expandForSpread(mountain, "mountain", mountainNeed),
      1,
    );
  };

  for (let relax = 0; relax <= 3; relax++) {
    const found = search(relax);
    if (found) return found;
  }
  throw new Error(`Could not build Vertical Transect for ${date}`);
}

function pickPack(
  slug: PackSlug,
  date: string,
  catalog: Species[],
  state: ScheduleState,
  catalogById: Map<string, Species>,
  avoidIds: Set<string>,
): string[] {
  const pack = PRACTICE_PACKS.find((entry) => entry.slug === slug);
  if (!pack) throw new Error(`Unknown pack ${slug}`);
  let pool = packPool(pack, catalog);
  const filtered = pool.filter((species) => !avoidIds.has(species.id));
  if (filtered.length >= 7) pool = filtered;
  const windowDays = noRepeatWindowDays(pool.length, 5);
  const chosen = pickVariedSpecies(pool, 5, {
    date,
    game: packGameKey(slug),
    state,
    windowDays,
    newCap: 1,
    crossGame: false,
    catalogById,
  });
  return sortByDifficulty(chosen).map((species) => species.id);
}

function resolveSpecies(ids: string[], catalogById: Map<string, Species>, date: string, label: string): Species[] {
  const resolved = ids.map((id) => catalogById.get(id) ?? null);
  if (resolved.some((species) => !species)) {
    throw new Error(`Published ${label} for ${date} references a missing species`);
  }
  return resolved as Species[];
}

function recordDay(state: ScheduleState, day: ScheduledDay): void {
  state.days.set(day.date, day);
  markUse(state, "daily", day.date, day.daily);
  markUse(state, "birds", day.date, day.birds);
  markUse(state, "stories", day.date, day.stories);
  markUse(state, "transect", day.date, day.transect);
  const cousinIds = day.cousins.flatMap((pairId) => {
    state.lastPairUse.set(pairId, day.date);
    const pair = cousinPair(pairId);
    return pair ? [pair.leftId, pair.rightId] : [];
  });
  markUse(state, "cousins", day.date, cousinIds);
  state.lastBoardUse.set(day.connections, day.date);
  const board = connectionsPuzzle(day.connections);
  if (board) markUse(state, "connections", day.date, speciesIdsForPuzzle(board));
  for (const pack of PRACTICE_PACKS) {
    markUse(state, packGameKey(pack.slug), day.date, day.packs[pack.slug] ?? []);
  }
  state.builtThrough = day.date;
}

function historyDay(date: string): ScheduledDay | null {
  const historic = SCHEDULE_HISTORY.days[date];
  if (!historic) return null;
  return {
    date,
    daily: historic.daily,
    birds: historic.birds,
    stories: historic.stories,
    transect: historic.transect,
    cousins: historic.cousins,
    connections: historic.connections,
    packs: {} as Record<PackSlug, string[]>,
  };
}

function buildLiveDay(catalog: Species[], date: string, state: ScheduleState, catalogById: Map<string, Species>): ScheduledDay {
  const dailySpeciesPool = dailyPool(catalog, date);
  const birdSpeciesPool = birdsPool(catalog, date);
  const dailyWindow = noRepeatWindowDays(dailySpeciesPool.length, 5);
  const birdsWindow = noRepeatWindowDays(birdSpeciesPool.length, 5);
  const storiesWindow = noRepeatWindowDays(dailySpeciesPool.length, 5);
  const crossDaily = dailySpeciesPool.length >= OWNER_POOL_FLOOR;
  const crossBirds = birdSpeciesPool.length >= OWNER_POOL_FLOOR;

  const daily = sortByDifficulty(
    pickVariedSpecies(dailySpeciesPool, 5, {
      date,
      game: "daily",
      state,
      windowDays: dailyWindow,
      newCap: 2,
      crossGame: crossDaily,
      catalogById,
    }),
  );
  const partial: ScheduledDay = {
    date,
    daily: daily.map((species) => species.id),
    birds: [],
    stories: [],
    transect: [],
    cousins: [],
    connections: "",
    packs: {} as Record<PackSlug, string[]>,
  };
  state.days.set(date, partial);

  const birds = sortByDifficulty(
    pickVariedSpecies(birdSpeciesPool, 5, {
      date,
      game: "birds",
      state,
      windowDays: birdsWindow,
      newCap: 1,
      crossGame: crossBirds,
      catalogById,
    }),
  );
  partial.birds = birds.map((species) => species.id);

  const stories = sortByDifficulty(
    pickVariedSpecies(dailySpeciesPool, 5, {
      date,
      game: "stories",
      state,
      windowDays: storiesWindow,
      newCap: 2,
      crossGame: crossDaily,
      catalogById,
      hardAvoid: new Set(partial.daily),
    }),
  );
  partial.stories = stories.map((species) => species.id);

  const transect = pickTransect(date, state, catalogById);
  partial.transect = transect.map((entry) => entry.speciesId);

  const cousins = pickCousinsPairs(date, state, catalogById);
  partial.cousins = cousins.map((pair) => pair.id);

  const connections = pickConnectionsBoard(date, state);
  partial.connections = connections.id;

  const avoid = new Set([...partial.daily, ...partial.stories]);
  const packs = {} as Record<PackSlug, string[]>;
  for (const pack of PRACTICE_PACKS) {
    packs[pack.slug] = pickPack(pack.slug, date, catalog, state, catalogById, avoid);
    markUse(state, packGameKey(pack.slug), date, packs[pack.slug]);
  }
  partial.packs = packs;
  return partial;
}

function bootstrapHistory(state: ScheduleState): void {
  let date = SCHEDULE_HISTORY.from;
  while (date <= SCHEDULE_HISTORY.through) {
    const day = historyDay(date);
    if (day) recordDay(state, day);
    date = addScheduleDays(date, 1);
  }
}

function ensureSchedule(catalog: Species[], date: string): ScheduleState {
  const fingerprint = catalogFingerprint(catalog);
  if (!cache || cache.fingerprint !== fingerprint) {
    cache = emptyState(fingerprint);
    bootstrapHistory(cache);
  }
  if (date < LIVE_SCHEDULE_START) return cache;
  const catalogById = new Map(catalog.map((species) => [species.id, species]));
  let cursor = cache.builtThrough ? addScheduleDays(cache.builtThrough, 1) : LIVE_SCHEDULE_START;
  if (cache.builtThrough && cache.builtThrough >= date) return cache;
  if (cursor < LIVE_SCHEDULE_START) cursor = LIVE_SCHEDULE_START;
  while (cursor <= date) {
    const day = buildLiveDay(catalog, cursor, cache, catalogById);
    recordDay(cache, day);
    cursor = addScheduleDays(cursor, 1);
  }
  return cache;
}

export function scheduledDay(catalog: Species[], date: string): ScheduledDay {
  const state = ensureSchedule(catalog, date < LIVE_SCHEDULE_START ? LIVE_SCHEDULE_START : date);
  const day = state.days.get(date);
  if (!day) throw new Error(`No scheduled day for ${date}`);
  return day;
}

export function selectScheduledDailySpecies(catalog: Species[], date: string): Species[] {
  const catalogById = new Map(catalog.map((species) => [species.id, species]));
  return resolveSpecies(scheduledDay(catalog, date).daily, catalogById, date, "Daily 5");
}

export function selectScheduledBirdSpecies(catalog: Species[], date: string): Species[] {
  const catalogById = new Map(catalog.map((species) => [species.id, species]));
  return resolveSpecies(scheduledDay(catalog, date).birds, catalogById, date, "Birds");
}

export function selectScheduledStorySpecies(catalog: Species[], date: string): Species[] {
  const catalogById = new Map(catalog.map((species) => [species.id, species]));
  return resolveSpecies(scheduledDay(catalog, date).stories, catalogById, date, "Field Stories");
}

export function selectScheduledTransectIds(catalog: Species[], date: string): string[] {
  return scheduledDay(catalog, date).transect;
}

export function selectScheduledCousinsPairIds(catalog: Species[], date: string): string[] {
  return scheduledDay(catalog, date).cousins;
}

export function selectScheduledConnectionsId(catalog: Species[], date: string): string {
  return scheduledDay(catalog, date).connections;
}

export function selectScheduledPackIds(catalog: Species[], date: string, slug: PackSlug): string[] {
  return scheduledDay(catalog, date).packs[slug] ?? [];
}

export function resetSpeciesScheduleCache(): void {
  cache = null;
}

export function liveScheduleDates(start: string, end: string): string[] {
  const dates: string[] = [];
  let date = start;
  while (date <= end) {
    dates.push(date);
    date = addScheduleDays(date, 1);
  }
  return dates;
}

export { HEADLINE_GAMES, PUBLISHED_SCHEDULE_THROUGH, isPublishedScheduleDate, dailyPool, birdsPool };
