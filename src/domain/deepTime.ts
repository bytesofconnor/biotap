import { addDays, daysBetween, hashString, puzzleNumberForDate, BIOTAP_EPOCH } from "@/domain/daily";
import { haversineKm } from "@/domain/geo";
import { DAILY_MULTIPLIERS, DEFAULT_DECAY_KM, BASE_MAX } from "@/domain/scoring";
import type { LngLat } from "@/domain/types";

export const DEEP_TIME_FULL_MARKS_KM = 150;
export const DEEP_TIME_DECAY_KM = DEFAULT_DECAY_KM;
export const DEEP_TIME_BASE_MAX = BASE_MAX;
export const DEEP_TIME_MULTIPLIERS = DAILY_MULTIPLIERS;
export const DEEP_TIME_MAX_SCORE = 1000;
export const DEEP_TIME_PICKS = 5;
export const DEEP_TIME_WINDOW_FLOOR = 30;
export const DEEP_TIME_EPOCH = BIOTAP_EPOCH;

export type DeepTimePack = "dinosaurs" | "after" | "ice" | "recent";
export type DeepTimeReveal = "plates" | "ice" | "islands";
export type DeepTimeSlice =
  | "218ma"
  | "152ma"
  | "126ma"
  | "90ma"
  | "76ma"
  | "53ma"
  | "33ma"
  | "14ma"
  | "6ma"
  | "ice"
  | "now";

export type DeepTimeSite = {
  lng: number;
  lat: number;
  paleoLng: number;
  paleoLat: number;
  oid?: string;
  path?: Array<[number, number]>;
};

export type DeepTimeImageCredit = {
  title: string;
  artist: string;
  license: string;
  page: string;
};

export type DeepTimeSpecies = {
  id: string;
  pack: DeepTimePack;
  slice: DeepTimeSlice;
  reveal: DeepTimeReveal;
  common: string;
  binomial: string;
  group: string;
  size: string;
  timeChip: string;
  ageMa: number;
  yearsBackLabel: string;
  guessHint: string;
  lived: string;
  whyTitle: string;
  why: string;
  thenCaption: string;
  nowCaption: string;
  sites: DeepTimeSite[];
  siteCount: number;
  image: string;
  imageCredit: DeepTimeImageCredit;
  sources: string[];
};

export type DeepTimeScore = {
  distanceKm: number;
  nearest: DeepTimeSite;
  baseScore: number;
  multiplier: number;
  points: number;
  fullMarks: boolean;
};

export type DeepTimeGuess = {
  speciesId: string;
  tap: LngLat;
  distanceKm: number;
  baseScore: number;
  multiplier: number;
  points: number;
};

export type DeepTimeRun = {
  date: string;
  mode: "daily" | "practice" | "archive";
  pack?: DeepTimePack;
  puzzleNumber: number;
  speciesIds: string[];
  guesses: DeepTimeGuess[];
  totalScore: number;
  completedAt: string;
};

export const DEEP_TIME_PACKS: Array<{
  id: DeepTimePack;
  title: string;
  span: string;
  slice: DeepTimeSlice;
}> = [
  { id: "dinosaurs", title: "Age of Dinosaurs", span: "Triassic to Cretaceous · 252–66 Ma", slice: "76ma" },
  { id: "after", title: "After the Dinosaurs", span: "Paleogene and Neogene · 66–2.6 Ma", slice: "33ma" },
  { id: "ice", title: "Ice Age", span: "Pleistocene · 2.6 Ma–11,700 years ago", slice: "ice" },
  { id: "recent", title: "Recently Lost", span: "Last 12,000 years, including the dodo", slice: "now" },
];

export const SLICE_LABELS: Record<DeepTimeSlice, string> = {
  "218ma": "218 million years ago",
  "152ma": "152 million years ago",
  "126ma": "126 million years ago",
  "90ma": "90 million years ago",
  "76ma": "66 million years ago",
  "53ma": "53 million years ago",
  "33ma": "34 million years ago",
  "14ma": "14 million years ago",
  "6ma": "6 million years ago",
  ice: "about 20,000 years ago",
  now: "today",
};

export function deepTimeNoRepeatWindow(poolSize: number, minRequiredPack = 7): number {
  const scaled = Math.floor(poolSize / DEEP_TIME_PICKS);
  const packLimit = Math.max(1, minRequiredPack - 1);
  const target = poolSize >= DEEP_TIME_WINDOW_FLOOR * DEEP_TIME_PICKS ? DEEP_TIME_WINDOW_FLOOR : scaled;
  return Math.max(1, Math.min(target, packLimit));
}

export function paleoPoint(site: DeepTimeSite): LngLat {
  return { lng: site.paleoLng, lat: site.paleoLat };
}

export function modernPoint(site: DeepTimeSite): LngLat {
  return { lng: site.lng, lat: site.lat };
}

export function nearestDeepTimeSite(
  tap: LngLat,
  sites: DeepTimeSite[],
  frame: "paleo" | "modern" = "paleo",
): { site: DeepTimeSite; distanceKm: number } {
  if (sites.length === 0) {
    throw new Error("Deep Time species has no fossil sites");
  }
  let best = sites[0]!;
  let bestKm = Number.POSITIVE_INFINITY;
  for (const site of sites) {
    const point = frame === "paleo" ? paleoPoint(site) : modernPoint(site);
    const km = haversineKm(tap, point);
    if (km < bestKm) {
      bestKm = km;
      best = site;
    }
  }
  return { site: best, distanceKm: bestKm };
}

export function deepTimeBaseScore(distanceKm: number): number {
  if (distanceKm <= DEEP_TIME_FULL_MARKS_KM) return DEEP_TIME_BASE_MAX;
  const beyond = distanceKm - DEEP_TIME_FULL_MARKS_KM;
  return Math.round(DEEP_TIME_BASE_MAX * Math.exp(-beyond / DEEP_TIME_DECAY_KM));
}

export function scoreDeepTimeGuess(
  tap: LngLat,
  sites: DeepTimeSite[],
  multiplier: number,
): DeepTimeScore {
  const nearest = nearestDeepTimeSite(tap, sites, "paleo");
  const baseScore = deepTimeBaseScore(nearest.distanceKm);
  return {
    distanceKm: nearest.distanceKm,
    nearest: nearest.site,
    baseScore,
    multiplier,
    points: Math.round(baseScore * multiplier),
    fullMarks: nearest.distanceKm <= DEEP_TIME_FULL_MARKS_KM,
  };
}

export function formatDeepTimeDistance(distanceKm: number): string {
  if (distanceKm <= DEEP_TIME_FULL_MARKS_KM) return "Within 150 km of a recorded fossil site";
  const rounded =
    distanceKm < 100 ? Math.round(distanceKm / 10) * 10 : Math.round(distanceKm / 100) * 100;
  return `About ${rounded.toLocaleString("en-US")} km away`;
}

export function interpolatePath(path: Array<[number, number]> | undefined, t: number, fallback: LngLat): LngLat {
  if (!path || path.length === 0) return fallback;
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (path.length - 1);
  const index = Math.min(path.length - 2, Math.floor(scaled));
  const local = scaled - index;
  const a = path[index] ?? path[0]!;
  const b = path[index + 1] ?? a;
  return {
    lng: a[0] + (b[0] - a[0]) * local,
    lat: a[1] + (b[1] - a[1]) * local,
  };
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

function shuffle<T>(items: T[], rand: () => number): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [next[i], next[j]] = [next[j]!, next[i]!];
  }
  return next;
}

type PoolItem = { id: string; pack: DeepTimePack };

function pickFrom(
  pool: PoolItem[],
  pack: DeepTimePack | null,
  blocked: Set<string>,
  rand: () => number,
): string | null {
  const eligible = pool.filter((item) => !blocked.has(item.id) && (pack == null || item.pack === pack));
  if (eligible.length === 0) return null;
  return shuffle(eligible, rand)[0]?.id ?? null;
}

export function buildDeepTimeDaily(date: string, pool: PoolItem[]): string[] {
  if (pool.length < DEEP_TIME_PICKS) {
    throw new Error("Deep Time pool is too small");
  }
  const packSizes = (["dinosaurs", "ice", "recent"] as DeepTimePack[]).map(
    (pack) => pool.filter((item) => item.pack === pack).length,
  );
  const window = deepTimeNoRepeatWindow(pool.length, Math.min(...packSizes));
  const start = DEEP_TIME_EPOCH;
  const days = Math.max(0, daysBetween(start, date));
  const usedByDay: string[][] = [];

  for (let offset = 0; offset <= days; offset++) {
    const day = addDays(start, offset);
    const blocked = new Set<string>();
    for (let back = 1; back <= window; back++) {
      const prev = usedByDay[offset - back];
      if (!prev) continue;
      for (const id of prev) blocked.add(id);
    }
    const rand = mulberry32(hashString(`deep-time:${day}`));
    const picks: string[] = [];
    const required: DeepTimePack[] = ["dinosaurs", "ice", "recent"];
    for (const pack of required) {
      const id =
        pickFrom(pool, pack, new Set([...blocked, ...picks]), rand) ??
        pickFrom(pool, pack, new Set(picks), rand);
      if (!id) throw new Error(`Could not schedule Deep Time ${pack} for ${day}`);
      picks.push(id);
    }
    while (picks.length < DEEP_TIME_PICKS) {
      const id = pickFrom(pool, null, new Set([...blocked, ...picks]), rand);
      if (!id) {
        const fallback = pickFrom(pool, null, new Set(picks), rand);
        if (!fallback) throw new Error(`Could not fill Deep Time for ${day}`);
        picks.push(fallback);
      } else {
        picks.push(id);
      }
    }
    usedByDay.push(shuffle(picks, rand));
  }

  return usedByDay[days] ?? [];
}

export function buildDeepTimePractice(pack: DeepTimePack, seed: string, pool: PoolItem[]): string[] {
  const packPool = pool.filter((item) => item.pack === pack);
  if (packPool.length === 0) throw new Error(`Empty Deep Time pack ${pack}`);
  const rand = mulberry32(hashString(`deep-time-practice:${pack}:${seed}`));
  const shuffled = shuffle(packPool, rand);
  const picks: string[] = [];
  while (picks.length < DEEP_TIME_PICKS) {
    picks.push(shuffled[picks.length % shuffled.length]!.id);
  }
  return picks;
}

export function deepTimePuzzleNumber(date: string): number {
  return puzzleNumberForDate(date);
}

export function formatDeepTimeShareText(input: {
  puzzleNumber: number;
  totalScore: number;
  percents: number[];
  origin?: string;
}): string {
  const squares = input.percents
    .map((percent) => {
      if (percent >= 95) return "🟩";
      if (percent >= 70) return "🟨";
      if (percent >= 35) return "🟧";
      return "⬛";
    })
    .join("");
  const origin = (input.origin ?? "https://biotap-zeta.vercel.app").replace(/\/$/, "");
  return [
    `WALLACEA · LOST WORLDS #${input.puzzleNumber}`,
    `${input.totalScore.toLocaleString("en-US")} / 1,000`,
    squares,
    "Can you place the lost worlds?",
    `${origin}/deep-time`,
  ].join("\n");
}

export function formatDeepTimeEarthLabel(species: {
  pack: DeepTimePack;
  ageMa: number;
  yearsBackLabel: string;
}): string {
  if (species.pack === "recent") return "today";
  if (species.pack === "ice") return "about 20,000 years ago";
  if (species.ageMa >= 1) return `${Math.round(species.ageMa)} million years ago`;
  return species.yearsBackLabel;
}

export function deepTimeCoastNote(slice: DeepTimeSlice): string {
  if (slice === "ice") {
    return "Land follows Natural Earth. Ice sheets follow Batchelor et al. 2019. Coastlines and ice edges differ a little between reconstructions.";
  }
  if (slice === "now") {
    return "Today's coastlines follow Natural Earth. Fossil dots are recorded finds, not a full range map.";
  }
  return "Coastlines are one reconstruction from the Cao et al. 2017 EarthByte model. Other scientific models differ, especially shorelines and shallow seas.";
}

export function deepTimeMapCredit(slice: DeepTimeSlice): string {
  if (slice === "ice") {
    return "Fossil sites: Paleobiology Database (CC BY 4.0). Land: Natural Earth. Ice: Batchelor et al. 2019 (CC BY 4.0).";
  }
  if (slice === "now") {
    return "Fossil sites: Paleobiology Database (CC BY 4.0). Map: Natural Earth.";
  }
  return "Fossil sites: Paleobiology Database (CC BY 4.0). Map: Cao et al. plate model, via EarthByte. Today: Natural Earth.";
}

export function deepTimeSourcesForPack(pack: DeepTimePack): string[] {
  const fossils = "Paleobiology Database occurrence download, CC BY 4.0, https://paleobiodb.org";
  if (pack === "ice") {
    return [
      fossils,
      "Natural Earth 50m land, public domain, https://www.naturalearthdata.com",
      "Batchelor et al. 2019 LGM ice outlines, CC BY 4.0",
    ];
  }
  if (pack === "recent") {
    return [fossils, "Natural Earth 50m land, public domain, https://www.naturalearthdata.com"];
  }
  return [
    fossils,
    "Cao et al. 2017 paleogeography / Matthews et al. 2016 plate model, EarthByte, CC BY 4.0",
    "Natural Earth 50m land, public domain, https://www.naturalearthdata.com",
  ];
}

export function formatDeepTimeImageCredit(credit: DeepTimeImageCredit): string {
  const title = credit.title
    .replace(/^File:/i, "")
    .replace(/\.[A-Za-z0-9]+$/, "")
    .replace(/_/g, " ")
    .trim();
  return `${title} · ${credit.artist} · ${credit.license}`;
}

export function deepTimeCentroid(points: LngLat[]): LngLat {
  if (points.length === 0) return { lng: 10, lat: 18 };
  let x = 0;
  let y = 0;
  let z = 0;
  for (const point of points) {
    const lat = (point.lat * Math.PI) / 180;
    const lng = (point.lng * Math.PI) / 180;
    x += Math.cos(lat) * Math.cos(lng);
    y += Math.cos(lat) * Math.sin(lng);
    z += Math.sin(lat);
  }
  const lng = (Math.atan2(y, x) * 180) / Math.PI;
  const hyp = Math.sqrt(x * x + y * y);
  const lat = (Math.atan2(z, hyp) * 180) / Math.PI;
  return { lng, lat };
}

export function oldestYearsBackLabel(species: Array<{ ageMa: number; yearsBackLabel: string }>): string {
  if (species.length === 0) return "—";
  const oldest = [...species].sort((a, b) => b.ageMa - a.ageMa)[0]!;
  if (oldest.ageMa >= 1) return `${Math.round(oldest.ageMa)}M`;
  return oldest.yearsBackLabel;
}

export function validateDeepTimeRun(input: {
  playerKey: string;
  dateKey: string;
  score: number;
  maxScore: number;
  speciesIds: string[];
  completedAt: string;
}): { ok: true } | { ok: false; reason: string } {
  if (!input.playerKey.trim()) return { ok: false, reason: "player_key_required" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.dateKey)) return { ok: false, reason: "date_invalid" };
  if (!Number.isInteger(input.score) || input.score < 0 || input.score > DEEP_TIME_MAX_SCORE) {
    return { ok: false, reason: "score_invalid" };
  }
  if (input.maxScore !== DEEP_TIME_MAX_SCORE) return { ok: false, reason: "max_score_invalid" };
  if (input.speciesIds.length !== DEEP_TIME_PICKS) return { ok: false, reason: "species_invalid" };
  if (Number.isNaN(Date.parse(input.completedAt))) return { ok: false, reason: "completed_at_invalid" };
  return { ok: true };
}
