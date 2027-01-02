import { addDays, daysBetween, hashString, puzzleNumberForDate, BIOTAP_EPOCH } from "@/domain/daily";
import { haversineKm } from "@/domain/geo";
import { DAILY_MULTIPLIERS, DEFAULT_DECAY_KM, BASE_MAX } from "@/domain/scoring";
import { findSpoilerTokens, sanitizeSpoilerText } from "@/domain/spoiler";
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

export type DeepTimeFactSource = {
  label: string;
  url: string;
};

export type DeepTimeProfile = {
  group?: string;
  size?: string;
  lived?: string;
  diet?: string;
  world?: string;
  fossilsFound?: string;
  extinction?: string;
  closestLivingRelatives?: string;
  surprisingFact?: string;
  intro?: string;
  sources: DeepTimeFactSource[];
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
  plate: string;
  photo?: string;
  derivedFromPhoto: boolean;
  imageCredit: DeepTimeImageCredit;
  plateCredit: DeepTimeImageCredit;
  photoCredit?: DeepTimeImageCredit;
  profile: DeepTimeProfile;
  sources: string[];
};

export type DeepTimeSpecimenView = "plate" | "photo";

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
  // Five picks a day must still fit after the window, so 104 species support 19 days, not 20.
  const room = Math.max(1, Math.floor((poolSize - DEEP_TIME_PICKS) / DEEP_TIME_PICKS));
  return Math.max(1, Math.min(target, packLimit, room));
}

/** Last Deep Time day published on the original 40-species pool. */
export const DEEP_TIME_PUBLISHED_THROUGH = "2027-01-02";

export const DEEP_TIME_LEGACY_SPECIES_IDS = [
  "tyrannosaurus-rex",
  "triceratops-horridus",
  "stegosaurus-stenops",
  "allosaurus-fragilis",
  "diplodocus",
  "velociraptor-mongoliensis",
  "spinosaurus-aegyptiacus",
  "ankylosaurus-magniventris",
  "iguanodon-bernissartensis",
  "archaeopteryx-lithographica",
  "plateosaurus",
  "edmontosaurus-annectens",
  "deinonychus-antirrhopus",
  "basilosaurus-cetoides",
  "otodus-megalodon",
  "gastornis",
  "uintatherium-anceps",
  "paraceratherium",
  "dorudon-atrox",
  "pakicetus",
  "entelodon",
  "mammuthus-primigenius",
  "smilodon-fatalis",
  "megatherium-americanum",
  "coelodonta-antiquitatis",
  "mammut-americanum",
  "megaloceros-giganteus",
  "glyptodon",
  "ursus-spelaeus",
  "diprotodon-optatum",
  "mammuthus-columbi",
  "arctodus-simus",
  "raphus-cucullatus",
  "thylacinus-cynocephalus",
  "hydrodamalis-gigas",
  "ectopistes-migratorius",
  "pinguinus-impennis",
  "dinornis",
  "aepyornis",
  "corythosaurus-casuarius",
] as const;

export function deepTimePhotoToggle(species: DeepTimeSpecies): boolean {
  return Boolean(species.photo) && species.derivedFromPhoto === false;
}

export function deepTimeShownImage(species: DeepTimeSpecies, view: DeepTimeSpecimenView): string {
  if (view === "photo" && deepTimePhotoToggle(species) && species.photo) return species.photo;
  return species.plate || species.image;
}

export function deepTimeShownCredit(species: DeepTimeSpecies, view: DeepTimeSpecimenView): DeepTimeImageCredit {
  if (view === "photo" && deepTimePhotoToggle(species) && species.photoCredit) return species.photoCredit;
  return species.plateCredit ?? species.imageCredit;
}

const PROFILE_HEDGE =
  /not specified|not given|not stated|does not |currently unclear|are unknown|is unknown|cited |not expanded/i;

export function deepTimeProfileValue(value: string | undefined): string | null {
  const text = value?.trim();
  if (!text || PROFILE_HEDGE.test(text)) return null;
  return text;
}

const DEEP_TIME_PLACE_WORDS = [
  "Mauritius",
  "Commander",
  "Bering",
  "Tasmania",
  "Tasmanian",
  "New Guinea",
  "Mongolia",
  "Wyoming",
  "Montana",
  "Dakota",
  "Dakotas",
  "Egypt",
  "Morocco",
  "Germany",
  "Switzerland",
  "Alabama",
  "Mississippi",
  "Louisiana",
  "Ireland",
  "Irish",
  "Eurasia",
  "Eurasian",
  "Laramidia",
  "Morrison",
  "Solnhofen",
  "Chatham",
  "Polynesia",
  "Polynesian",
  "Cuba",
  "Cuban",
  "Shasta",
  "Gobi",
  "Pakistan",
  "Kazakhstan",
  "United States",
  "North Pacific",
  "South Island",
  "North Island",
];

export function deepTimeTextSpoils(text: string, species: DeepTimeSpecies): boolean {
  const allowed = new Set(findSpoilerTokens(`${species.common} ${species.binomial}`));
  if (findSpoilerTokens(text).some((token) => !allowed.has(token))) return true;
  const named = `${species.common} ${species.binomial}`.toLowerCase();
  return DEEP_TIME_PLACE_WORDS.some((place) => {
    const pattern = new RegExp(`\\b${place.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    return pattern.test(text) && !pattern.test(named);
  });
}

export function deepTimeProfileRows(
  species: DeepTimeSpecies,
  revealed: boolean,
): Array<{ label: string; value: string }> {
  const profile = species.profile;
  const rows: Array<{ label: string; value: string | null }> = [
    { label: "When it lived", value: deepTimeProfileValue(profile.lived) },
    { label: "Size", value: deepTimeProfileValue(profile.size ?? species.size) },
    { label: "Diet", value: deepTimeProfileValue(profile.diet) },
    { label: "Extinction", value: deepTimeProfileValue(profile.extinction) },
    { label: "Living relatives", value: deepTimeProfileValue(profile.closestLivingRelatives) },
    { label: "Surprising fact", value: deepTimeProfileValue(profile.surprisingFact) },
  ];
  if (revealed) {
    rows.push(
      { label: "World", value: deepTimeProfileValue(profile.world) },
      { label: "Fossils found", value: deepTimeProfileValue(profile.fossilsFound) },
    );
  }
  return rows.filter((row): row is { label: string; value: string } => {
    if (!row.value) return false;
    if (!revealed && deepTimeTextSpoils(row.value, species)) return false;
    return true;
  });
}

export function deepTimePreGuessCopy(species: DeepTimeSpecies): string[] {
  return [species.guessHint, species.timeChip, species.group, species.size].filter(Boolean);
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

function scheduleWindow(pool: PoolItem[]): number {
  const packSizes = (["dinosaurs", "ice", "recent"] as DeepTimePack[]).map(
    (pack) => pool.filter((item) => item.pack === pack).length,
  );
  return deepTimeNoRepeatWindow(pool.length, Math.min(...packSizes));
}

const REQUIRED_PACKS: DeepTimePack[] = ["dinosaurs", "ice", "recent"];

function uniquePackCount(days: string[][], pool: PoolItem[], pack: DeepTimePack): number {
  const ids = new Set(pool.filter((item) => item.pack === pack).map((item) => item.id));
  const seen = new Set<string>();
  for (const day of days) {
    for (const id of day) if (ids.has(id)) seen.add(id);
  }
  return seen.size;
}

/** How many species from a required pack today can use without starving later days in the window. */
function requiredPackBudget(history: string[][], pool: PoolItem[], pack: DeepTimePack, window: number): number {
  const packSize = pool.filter((item) => item.pack === pack).length;
  let budget = packSize;
  for (let ahead = 0; ahead < window; ahead++) {
    const stillBlocked = history.slice(Math.max(0, history.length - (window - ahead)));
    const used = uniquePackCount(stillBlocked, pool, pack);
    const bound = packSize - used - ahead;
    budget = Math.min(budget, bound);
  }
  return budget;
}

function scheduleDay(
  day: string,
  pool: PoolItem[],
  blocked: Set<string>,
  reserveRequired: boolean,
  history: string[][],
  window: number,
): string[] {
  const rand = mulberry32(hashString(`deep-time:${day}`));
  const picks: string[] = [];
  const budgets = new Map<DeepTimePack, number>();
  if (reserveRequired) {
    for (const pack of REQUIRED_PACKS) budgets.set(pack, requiredPackBudget(history, pool, pack, window));
  }
  for (const pack of REQUIRED_PACKS) {
    if (reserveRequired && (budgets.get(pack) ?? 0) < 1) {
      throw new Error(`Could not schedule Deep Time ${pack} for ${day}`);
    }
    const id = reserveRequired
      ? pickFrom(pool, pack, new Set([...blocked, ...picks]), rand)
      : pickFrom(pool, pack, new Set([...blocked, ...picks]), rand) ??
        pickFrom(pool, pack, new Set(picks), rand);
    if (!id) throw new Error(`Could not schedule Deep Time ${pack} for ${day}`);
    picks.push(id);
  }
  while (picks.length < DEEP_TIME_PICKS) {
    const taken = new Set([...blocked, ...picks]);
    const extraPool = reserveRequired
      ? pool.filter((item) => {
          const budget = budgets.get(item.pack);
          if (budget == null) return true;
          const usedToday = picks.filter((id) => pool.find((entry) => entry.id === id)?.pack === item.pack).length;
          return usedToday < budget;
        })
      : pool;
    const id = pickFrom(extraPool, null, taken, rand);
    if (!id) {
      if (reserveRequired) throw new Error(`Could not fill Deep Time for ${day}`);
      const fallback = pickFrom(pool, null, new Set(picks), rand);
      if (!fallback) throw new Error(`Could not fill Deep Time for ${day}`);
      picks.push(fallback);
    } else {
      picks.push(id);
    }
  }
  return shuffle(picks, rand);
}

export function buildDeepTimeDaily(date: string, pool: PoolItem[]): string[] {
  if (pool.length < DEEP_TIME_PICKS) {
    throw new Error("Deep Time pool is too small");
  }
  const legacyIds = new Set<string>(DEEP_TIME_LEGACY_SPECIES_IDS);
  const legacyPool = pool.filter((item) => legacyIds.has(item.id));
  const start = DEEP_TIME_EPOCH;
  const days = Math.max(0, daysBetween(start, date));
  const usedByDay: string[][] = [];

  for (let offset = 0; offset <= days; offset++) {
    const day = addDays(start, offset);
    const published = day <= DEEP_TIME_PUBLISHED_THROUGH;
    const dayPool = published && legacyPool.length >= DEEP_TIME_PICKS ? legacyPool : pool;
    const window = scheduleWindow(dayPool);
    const blocked = new Set<string>();
    for (let back = 1; back <= window; back++) {
      const prev = usedByDay[offset - back];
      if (!prev) continue;
      for (const id of prev) blocked.add(id);
    }
    usedByDay.push(scheduleDay(day, dayPool, blocked, !published, usedByDay, window));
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
  const raw = `${title} · ${credit.artist} · ${credit.license}`;
  let cleaned = raw.replace(/\bUnited States of America\b/gi, "").replace(/\bUnited States\b/gi, "");
  cleaned = sanitizeSpoilerText(cleaned);
  for (const place of DEEP_TIME_PLACE_WORDS) {
    cleaned = cleaned.replace(new RegExp(`\\b${place.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi"), "");
  }
  cleaned = cleaned
    .replace(/\bfrom\s*,/gi, ",")
    .replace(/\bfrom\s*·/gi, "·")
    .replace(/\bof\s*·/gi, "·")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+,/g, ",")
    .replace(/,\s*·/g, " ·")
    .replace(/\s+·\s+·/g, " · ")
    .replace(/^[,\s·]+|[,\s·]+$/g, "")
    .trim();
  return cleaned || raw;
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
