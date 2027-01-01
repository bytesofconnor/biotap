import { SPECIES_CATALOG } from "@/data/species";
import { hashString, mulberry32, puzzleNumberForDate } from "./daily";
import { publishedTransectIds } from "./publishedSchedule";
import { LIVE_SCHEDULE_START, selectScheduledTransectIds } from "./speciesSchedule";
import { shareSquareForPercent } from "@/lib/shareText";
import {
  TRANSECT_RUN_MAX,
  TRANSECT_STORAGE_KEY,
  type TransectGuess,
  type TransectMode,
  type TransectRun,
} from "./transectKeys";
import {
  TRANSECT_DECAY_METERS,
  TRANSECT_ROUND_MAX,
  TRANSECT_ROUNDS,
  TRANSECT_SPECIES,
  clampTransectMeters,
  dailyTransectHasSpread,
  dailyTransectSpeciesPool,
  getTransectSpecies,
  sweetSpotZones,
  transectPoolByBucket,
  zoneForMeters,
  type TransectSpecies,
  type VerticalZone,
} from "./transectPool";

export {
  TRANSECT_DECAY_METERS,
  TRANSECT_MAX_METERS,
  TRANSECT_MIN_METERS,
  TRANSECT_ROUND_MAX,
  TRANSECT_ROUNDS,
  TRANSECT_SPECIES,
  TRANSECT_SPECIES_BY_ID,
  VERTICAL_ZONES,
  clampTransectMeters,
  dailyTransectHasSpread,
  dailyTransectSpeciesPool,
  getTransectSpecies,
  transectHas3dModel,
  transectPoolByBucket,
  zoneForMeters,
  LEGACY_TRANSECT_SPECIES_IDS,
  type TransectBucket,
  type TransectSpecies,
  type VerticalZone,
  type VerticalZoneId,
} from "./transectPool";
export {
  TRANSECT_RUN_MAX,
  TRANSECT_STORAGE_KEY,
  type TransectGuess,
  type TransectMode,
  type TransectRun,
};

export type TransectRound = {
  index: number;
  speciesId: string;
};

export type TransectPuzzle = {
  date: string;
  puzzleNumber: number;
  mode: TransectMode;
  rounds: TransectRound[];
};


export function formatMeters(meters: number): string {
  const value = clampTransectMeters(meters);
  const abs = Math.abs(value).toLocaleString("en-US");
  if (value > 0) return `+${abs} m`;
  if (value < 0) return `-${abs} m`;
  return "0 m";
}

export function formatTransectReadout(meters: number): string {
  const zone = zoneForMeters(meters);
  return `${formatMeters(meters)} · ${zone.shortName}`;
}

/** Mid-band snap used when a player taps a named vertical zone. */
export function snapMetersForZone(zone: VerticalZone): number {
  return clampTransectMeters(Math.round((zone.minMeters + zone.maxMeters) / 2));
}

export function formatTransectDelta(distanceMeters: number, insideBand: boolean): string {
  if (insideBand || distanceMeters <= 0) return "Spot on!";
  return `${Math.round(distanceMeters).toLocaleString("en-US")} m off`;
}

export function transectScoreTone(score: number): "perfect" | "strong" | "fair" | "miss" {
  if (score >= 95) return "perfect";
  if (score >= 70) return "strong";
  if (score >= 35) return "fair";
  return "miss";
}

/**
 * Piecewise column scale so the sunlit sea, coast, and forest get enough
 * travel for a thumb, while the full −4,000 m to +6,000 m slice still fits.
 */
const COLUMN_STOPS = [
  { meters: -4000, unit: 0 },
  { meters: -1000, unit: 0.16 },
  { meters: -200, unit: 0.3 },
  { meters: 0, unit: 0.42 },
  { meters: 200, unit: 0.5 },
  { meters: 800, unit: 0.6 },
  { meters: 1800, unit: 0.7 },
  { meters: 3500, unit: 0.82 },
  { meters: 6000, unit: 1 },
] as const;

function interpolate(
  value: number,
  fromKey: "meters" | "unit",
  toKey: "meters" | "unit",
): number {
  const first = COLUMN_STOPS[0]!;
  const last = COLUMN_STOPS[COLUMN_STOPS.length - 1]!;
  if (value <= first[fromKey]) return first[toKey];
  if (value >= last[fromKey]) return last[toKey];
  for (let i = 1; i < COLUMN_STOPS.length; i++) {
    const prev = COLUMN_STOPS[i - 1]!;
    const next = COLUMN_STOPS[i]!;
    if (value <= next[fromKey]) {
      const span = next[fromKey] - prev[fromKey];
      const t = span === 0 ? 0 : (value - prev[fromKey]) / span;
      return prev[toKey] + t * (next[toKey] - prev[toKey]);
    }
  }
  return last[toKey];
}

export function metersToUnit(meters: number): number {
  return interpolate(clampTransectMeters(meters), "meters", "unit");
}

export function unitToMeters(unit: number): number {
  const clamped = Math.min(1, Math.max(0, unit));
  return clampTransectMeters(interpolate(clamped, "unit", "meters"));
}

export function distanceOutsideBand(meters: number, entry: TransectSpecies): number {
  const value = clampTransectMeters(meters);
  if (value < entry.minMeters) return entry.minMeters - value;
  if (value > entry.maxMeters) return value - entry.maxMeters;
  return 0;
}

export function scoreTransectGuess(meters: number, entry: TransectSpecies): number {
  const distance = distanceOutsideBand(meters, entry);
  if (distance <= 0) return TRANSECT_ROUND_MAX;
  return Math.max(0, Math.round(TRANSECT_ROUND_MAX * Math.exp(-distance / TRANSECT_DECAY_METERS)));
}

export function scoreTransectRound(meters: number, speciesId: string): TransectGuess {
  const entry = getTransectSpecies(speciesId);
  const clamped = clampTransectMeters(meters);
  const distanceMeters = distanceOutsideBand(clamped, entry);
  return {
    speciesId,
    meters: clamped,
    score: scoreTransectGuess(clamped, entry),
    insideBand: distanceMeters === 0,
    distanceMeters,
  };
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

function takeUnique(pool: TransectSpecies[], count: number, rng: () => number, used: Set<string>): TransectSpecies[] {
  const available = shuffle(
    pool.filter((entry) => !used.has(entry.speciesId)),
    rng,
  );
  const chosen = available.slice(0, count);
  for (const entry of chosen) used.add(entry.speciesId);
  return chosen;
}


function pickDailyTransectEntries(date: string, attempt: number): TransectSpecies[] {
  const seed = attempt === 0 ? `biotap-transect:${date}` : `biotap-transect:${date}:spread${attempt}`;
  const rng = mulberry32(hashString(seed));
  const pool = dailyTransectSpeciesPool(date);
  const used = new Set<string>();
  const marine = takeUnique(transectPoolByBucket("marine", pool), 2, rng, used);
  const lowland = takeUnique(transectPoolByBucket("lowland", pool), 1, rng, used);
  const mountain = takeUnique(transectPoolByBucket("mountain", pool), 2, rng, used);
  return shuffle([...marine, ...lowland, ...mountain], rng);
}

function puzzleFromEntries(date: string, mode: TransectMode, entries: TransectSpecies[]): TransectPuzzle {
  return {
    date,
    puzzleNumber: mode === "daily" ? puzzleNumberForDate(date) : 0,
    mode,
    rounds: entries.map((entry, index) => ({
      index,
      speciesId: entry.speciesId,
    })),
  };
}

export function selectDailyTransect(date: string): TransectPuzzle {
  const published = publishedTransectIds(date);
  if (published) {
    return puzzleFromEntries(
      date,
      "daily",
      published.map((speciesId) => getTransectSpecies(speciesId)),
    );
  }
  if (date >= LIVE_SCHEDULE_START) {
    return puzzleFromEntries(
      date,
      "daily",
      selectScheduledTransectIds(SPECIES_CATALOG, date).map((speciesId) => getTransectSpecies(speciesId)),
    );
  }
  let best: TransectSpecies[] | null = null;
  let bestZones = 0;
  for (let attempt = 0; attempt < 48; attempt++) {
    const chosen = pickDailyTransectEntries(date, attempt);
    if (chosen.length !== TRANSECT_ROUNDS) {
      throw new Error(`Daily transect for ${date} did not fill 5 rounds`);
    }
    if (dailyTransectHasSpread(chosen)) {
      return puzzleFromEntries(date, "daily", chosen);
    }
    const zones = sweetSpotZones(chosen).size;
    if (!best || zones > bestZones) {
      best = chosen;
      bestZones = zones;
    }
  }
  if (best && best.length === TRANSECT_ROUNDS) {
    return puzzleFromEntries(date, "daily", best);
  }
  throw new Error(`Daily transect for ${date} did not fill 5 rounds`);
}

export function selectPracticeTransect(seed = "practice"): TransectPuzzle {
  const rng = mulberry32(hashString(`biotap-transect-practice:${seed}`));
  const used = new Set<string>();
  const marine = takeUnique(transectPoolByBucket("marine"), 1, rng, used);
  const lowland = takeUnique(transectPoolByBucket("lowland"), 1, rng, used);
  const mountain = takeUnique(transectPoolByBucket("mountain"), 1, rng, used);
  const rest = takeUnique(TRANSECT_SPECIES, 2, rng, used);
  const rounds = shuffle([...marine, ...lowland, ...mountain, ...rest], rng).map((entry, index) => ({
    index,
    speciesId: entry.speciesId,
  }));
  return {
    date: seed,
    puzzleNumber: 0,
    mode: "practice",
    rounds,
  };
}

export function formatTransectShareText(
  run: Pick<TransectRun, "mode" | "puzzleNumber" | "totalScore" | "guesses">,
  origin?: string,
): string {
  const header =
    run.mode === "practice"
      ? `Wallacea Transect Practice · ${run.totalScore}/${TRANSECT_RUN_MAX}`
      : `Wallacea Transect #${run.puzzleNumber} · ${run.totalScore}/${TRANSECT_RUN_MAX}`;
  const grid = run.guesses.map((guess) => shareSquareForPercent(guess.score)).join("");
  const base = (origin ?? "").replace(/\/$/, "") || "https://biotap-zeta.vercel.app";
  return [header, grid, `${base}/transect`].join("\n");
}

export function emptyTransectRun(puzzle: TransectPuzzle): TransectRun {
  return {
    date: puzzle.date,
    mode: puzzle.mode,
    puzzleNumber: puzzle.puzzleNumber,
    speciesIds: puzzle.rounds.map((round) => round.speciesId),
    guesses: [],
    totalScore: 0,
    completedAt: "",
  };
}
