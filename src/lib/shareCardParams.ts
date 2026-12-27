import { NATURALIST_RANKS } from "@/domain/atlas";
import { CONNECTIONS_TIER_META, type ConnectionsTier } from "@/domain/connections";
import { sanitizeDossierDisplayName } from "@/domain/fieldDossier";
import { FIELD_ACCENTS, GROUP_EMBLEMS, isFieldAccent, isGroupEmblem } from "@/domain/groups";
import { SCORE_RANKS } from "@/domain/ranks";
import { TAXON_GROUPS, WWF_REALMS, type BiogeographicRealm } from "@/domain/types";
import { DAILY_MULTIPLIERS } from "@/domain/scoring";
import { resolvePublicSiteHost } from "@/lib/siteUrl";

export const SHARE_CARD_WIDTH = 900;
export const SHARE_CARD_HEIGHT = 1125;

export const RESULT_MODES = ["daily", "birds", "archive", "connections", "cousins", "transect"] as const;
export type ResultShareMode = (typeof RESULT_MODES)[number];

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;

export type DossierShareCard = {
  name: string;
  rank: string;
  realm: string;
  focus: string;
  found: number;
  total: number;
  discoveredPct: string;
  bestDaily: number | null;
  expeditions: number;
  streak: number;
  emblem: (typeof GROUP_EMBLEMS)[number];
  color: (typeof FIELD_ACCENTS)[number];
  passport: string;
  homeRealm: BiogeographicRealm | "";
  discoveredRealms: BiogeographicRealm[];
  pips: boolean[];
  host: string;
};

export type DailyResultRound = {
  distanceKm: number;
  percent: number;
  multiplier: number;
  insideRange: boolean;
};

export type DailyResultShareCard = {
  mode: "daily" | "birds" | "archive";
  puzzleNumber: number;
  score: number;
  maxScore: number;
  instinct: string | null;
  rank: string;
  streak: number;
  dateLabel: string;
  rounds: DailyResultRound[];
  closestKm: number;
  medianKm: number;
  closeRounds: number;
  host: string;
};

export type ConnectionsResultShareCard = {
  mode: "connections";
  puzzleNumber: number;
  solved: number;
  mistakes: number;
  mistakesLeft: number;
  won: boolean;
  rows: ConnectionsTier[][];
  host: string;
};

export type CousinsResultShareCard = {
  mode: "cousins";
  puzzleNumber: number;
  score: number;
  maxScore: number;
  hits: boolean[];
  streak: number;
  host: string;
};

export type TransectResultShareCard = {
  mode: "transect";
  puzzleNumber: number;
  practice: boolean;
  score: number;
  maxScore: number;
  scores: number[];
  hits: boolean[];
  deltas: number[];
  host: string;
};

export type ResultShareCard =
  | DailyResultShareCard
  | ConnectionsResultShareCard
  | CousinsResultShareCard
  | TransectResultShareCard;

function safeText(raw: string | null, max: number, fallback: string): string {
  const cleaned = (raw ?? "").replace(CONTROL_CHARS_RE, "").replace(/\s+/g, " ").trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, max);
}

function clampInt(raw: string | null, min: number, max: number, fallback: number): number {
  if (!raw || !/^-?\d{1,8}$/.test(raw.trim())) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function clampNumber(raw: string | null, min: number, max: number, fallback: number): number {
  if (!raw || !/^-?\d{1,8}(?:\.\d{1,3})?$/.test(raw.trim())) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function parseList(raw: string | null, maxItems: number): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

function parseBoolList(raw: string | null, length: number, fallback: boolean): boolean[] {
  const parts = parseList(raw, length);
  return Array.from({ length }, (_, index) => {
    const value = parts[index];
    if (value === "1" || value === "true") return true;
    if (value === "0" || value === "false") return false;
    return fallback;
  });
}

function parseNumberList(raw: string | null, length: number, min: number, max: number, fallback: number): number[] {
  const parts = parseList(raw, length);
  return Array.from({ length }, (_, index) => clampNumber(parts[index] ?? null, min, max, fallback));
}

function isRealm(value: string): value is BiogeographicRealm {
  return (WWF_REALMS as readonly string[]).includes(value);
}

function knownRank(raw: string | null, fallback: string): string {
  const value = safeText(raw, 32, fallback);
  const titles = [...NATURALIST_RANKS.map((rank) => rank.title), ...SCORE_RANKS.map((rank) => rank.title)];
  return titles.includes(value) ? value : fallback;
}

export function passportFromName(name: string): string {
  let hash = 2166136261;
  for (let i = 0; i < name.length; i += 1) {
    hash ^= name.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(4, "0").slice(-4);
}

export function discoveredPercentLabel(found: number, total: number): string {
  if (total <= 0) return "0%";
  const pct = Math.round((found / total) * 1000) / 10;
  return `${pct}%`;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] ?? 0;
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

export function parseDossierShareParams(searchParams: URLSearchParams, host = resolvePublicSiteHost()): DossierShareCard {
  const name = sanitizeDossierDisplayName((searchParams.get("name") ?? "").replace(/[<>]/g, ""));
  const found = clampInt(searchParams.get("found"), 0, 500, 0);
  const total = clampInt(searchParams.get("total"), 1, 500, 150);
  const bestRaw = searchParams.get("best");
  const bestDaily = bestRaw && bestRaw !== "—" && bestRaw !== "" ? clampInt(bestRaw, 0, 1000, 0) : null;
  const emblemRaw = searchParams.get("emblem");
  const colorRaw = searchParams.get("color");
  const homeRaw = safeText(searchParams.get("home"), 24, "");
  const realmRaw = safeText(searchParams.get("realm"), 24, "");
  const focusRaw = safeText(searchParams.get("focus"), 32, "");
  const discoveredRealms = parseList(searchParams.get("realms"), 8).filter(isRealm);
  const passportRaw = safeText(searchParams.get("passport"), 4, "");
  const passport = /^[A-Z0-9]{4}$/i.test(passportRaw) ? passportRaw.toUpperCase() : passportFromName(name);

  return {
    name,
    rank: knownRank(searchParams.get("rank"), "Trail Scribe"),
    realm: isRealm(realmRaw) ? realmRaw : "Uncharted",
    focus: (TAXON_GROUPS as readonly string[]).includes(focusRaw) ? focusRaw : "All life",
    found: Math.min(found, total),
    total,
    discoveredPct: discoveredPercentLabel(Math.min(found, total), total),
    bestDaily,
    expeditions: clampInt(searchParams.get("expeditions"), 0, 9999, 0),
    streak: clampInt(searchParams.get("streak"), 0, 9999, 0),
    emblem: isGroupEmblem(emblemRaw) ? emblemRaw : "compass",
    color: isFieldAccent(colorRaw) ? colorRaw : "brass",
    passport,
    homeRealm: isRealm(homeRaw) ? homeRaw : "",
    discoveredRealms,
    pips: parseBoolList(searchParams.get("pips"), 7, false),
    host: safeText(searchParams.get("host"), 80, host) || host,
  };
}

function parseDailyMode(raw: string | null): DailyResultShareCard["mode"] {
  if (raw === "birds" || raw === "archive") return raw;
  return "daily";
}

function parseConnectionsRows(raw: string | null): ConnectionsTier[][] {
  const rows = (raw ?? "")
    .split("|")
    .map((row) => row.trim())
    .filter(Boolean)
    .slice(0, 8);
  if (rows.length === 0) {
    return [
      [1, 1, 1, 1],
      [2, 2, 2, 2],
      [3, 3, 3, 3],
      [4, 4, 4, 4],
    ];
  }
  return rows.map((row) =>
    Array.from({ length: 4 }, (_, index) => {
      const char = row[index] ?? "1";
      if (char === "2" || char === "G") return 2;
      if (char === "3" || char === "B") return 3;
      if (char === "4" || char === "P") return 4;
      return 1;
    }),
  );
}

export function parseResultShareParams(searchParams: URLSearchParams, host = resolvePublicSiteHost()): ResultShareCard {
  const modeRaw = searchParams.get("mode");
  const resolvedHost = safeText(searchParams.get("host"), 80, host) || host;

  if (modeRaw === "connections") {
    const mistakes = clampInt(searchParams.get("mistakes"), 0, 4, 0);
    return {
      mode: "connections",
      puzzleNumber: clampInt(searchParams.get("n"), 0, 999999, 1),
      solved: clampInt(searchParams.get("solved"), 0, 4, 0),
      mistakes,
      mistakesLeft: clampInt(searchParams.get("left"), 0, 4, Math.max(0, 4 - mistakes)),
      won: searchParams.get("won") === "1" || searchParams.get("won") === "true",
      rows: parseConnectionsRows(searchParams.get("rows")),
      host: resolvedHost,
    };
  }

  if (modeRaw === "cousins") {
    const maxScore = clampInt(searchParams.get("max"), 1, 10, 5);
    return {
      mode: "cousins",
      puzzleNumber: clampInt(searchParams.get("n"), 0, 999999, 1),
      score: clampInt(searchParams.get("score"), 0, maxScore, 0),
      maxScore,
      hits: parseBoolList(searchParams.get("hits"), maxScore, false),
      streak: clampInt(searchParams.get("streak"), 0, 9999, 0),
      host: resolvedHost,
    };
  }

  if (modeRaw === "transect") {
    return {
      mode: "transect",
      puzzleNumber: clampInt(searchParams.get("n"), 0, 999999, 1),
      practice: searchParams.get("practice") === "1",
      score: clampInt(searchParams.get("score"), 0, 500, 0),
      maxScore: clampInt(searchParams.get("max"), 1, 500, 500),
      scores: parseNumberList(searchParams.get("scores"), 5, 0, 100, 0),
      hits: parseBoolList(searchParams.get("hits"), 5, false),
      deltas: parseNumberList(searchParams.get("delta"), 5, 0, 20000, 0),
      host: resolvedHost,
    };
  }

  const distances = parseNumberList(searchParams.get("km"), 5, 0, 25000, 0);
  const percents = parseNumberList(searchParams.get("pct"), 5, 0, 100, 0);
  const inside = parseBoolList(searchParams.get("in"), 5, false);
  const multipliers = parseNumberList(searchParams.get("mult"), 5, 1, 3, 1).map((value, index) => {
    const fallback = DAILY_MULTIPLIERS[index] ?? 1;
    return value === 1 || value === 2 || value === 3 ? value : fallback;
  });
  const rounds: DailyResultRound[] = distances.map((distanceKm, index) => ({
    distanceKm,
    percent: percents[index] ?? 0,
    multiplier: multipliers[index] ?? DAILY_MULTIPLIERS[index] ?? 1,
    insideRange: inside[index] ?? false,
  }));
  const instinctRaw = safeText(searchParams.get("instinct"), 8, "");
  const instinct = /^\d\/5$/.test(instinctRaw) ? instinctRaw : null;
  const dateLabel = safeText(searchParams.get("date"), 24, "");

  return {
    mode: parseDailyMode(modeRaw),
    puzzleNumber: clampInt(searchParams.get("n"), 0, 999999, 1),
    score: clampInt(searchParams.get("score"), 0, 1000, 0),
    maxScore: clampInt(searchParams.get("max"), 1, 1000, 1000),
    instinct,
    rank: knownRank(searchParams.get("rank"), "Trail Scribe"),
    streak: clampInt(searchParams.get("streak"), 0, 9999, 0),
    dateLabel,
    rounds,
    closestKm: Math.min(...rounds.map((round) => round.distanceKm)),
    medianKm: Math.round(median(rounds.map((round) => round.distanceKm))),
    closeRounds: rounds.filter((round) => round.insideRange || round.distanceKm <= 800).length,
    host: resolvedHost,
  };
}

export function dossierShareCardPath(input: {
  name: string;
  rank: string;
  realm?: string;
  focus?: string;
  found: number;
  total: number;
  bestDaily?: number | null;
  expeditions: number;
  streak: number;
  emblem?: string;
  color?: string;
  passport?: string;
  homeRealm?: string;
  discoveredRealms?: string[];
  pips?: boolean[];
  origin?: string;
}): string {
  const params = new URLSearchParams();
  params.set("name", input.name);
  params.set("rank", input.rank);
  if (input.realm) params.set("realm", input.realm);
  if (input.focus) params.set("focus", input.focus);
  params.set("found", String(input.found));
  params.set("total", String(input.total));
  if (input.bestDaily != null) params.set("best", String(input.bestDaily));
  params.set("expeditions", String(input.expeditions));
  params.set("streak", String(input.streak));
  if (input.emblem) params.set("emblem", input.emblem);
  if (input.color) params.set("color", input.color);
  params.set("passport", input.passport ?? passportFromName(input.name));
  if (input.homeRealm) params.set("home", input.homeRealm);
  if (input.discoveredRealms?.length) params.set("realms", input.discoveredRealms.join(","));
  if (input.pips?.length) params.set("pips", input.pips.map((pip) => (pip ? "1" : "0")).join(","));
  return `/api/share-card/dossier?${params.toString()}`;
}

export function dailyResultShareCardPath(input: {
  mode: "daily" | "birds" | "archive";
  puzzleNumber: number;
  score: number;
  maxScore: number;
  instinct?: string | null;
  rank: string;
  streak: number;
  dateLabel?: string;
  rounds: Array<{ distanceKm: number; percent: number; multiplier: number; insideRange: boolean }>;
  origin?: string;
}): string {
  const params = new URLSearchParams();
  params.set("mode", input.mode);
  params.set("n", String(input.puzzleNumber));
  params.set("score", String(input.score));
  params.set("max", String(input.maxScore));
  if (input.instinct) params.set("instinct", input.instinct);
  params.set("rank", input.rank);
  params.set("streak", String(input.streak));
  if (input.dateLabel) params.set("date", input.dateLabel);
  params.set("km", input.rounds.map((round) => String(Math.round(round.distanceKm))).join(","));
  params.set("pct", input.rounds.map((round) => String(Math.round(round.percent))).join(","));
  params.set("mult", input.rounds.map((round) => String(round.multiplier)).join(","));
  params.set("in", input.rounds.map((round) => (round.insideRange ? "1" : "0")).join(","));
  return `/api/share-card/result?${params.toString()}`;
}

export function connectionsResultShareCardPath(input: {
  puzzleNumber: number;
  solved: number;
  mistakes: number;
  won: boolean;
  rows: ConnectionsTier[][];
  origin?: string;
}): string {
  const params = new URLSearchParams();
  params.set("mode", "connections");
  params.set("n", String(input.puzzleNumber));
  params.set("solved", String(input.solved));
  params.set("mistakes", String(input.mistakes));
  params.set("left", String(Math.max(0, 4 - input.mistakes)));
  params.set("won", input.won ? "1" : "0");
  params.set("rows", input.rows.map((row) => row.join("")).join("|"));
  return `/api/share-card/result?${params.toString()}`;
}

export function cousinsResultShareCardPath(input: {
  puzzleNumber: number;
  score: number;
  maxScore: number;
  hits: boolean[];
  streak?: number;
  origin?: string;
}): string {
  const params = new URLSearchParams();
  params.set("mode", "cousins");
  params.set("n", String(input.puzzleNumber));
  params.set("score", String(input.score));
  params.set("max", String(input.maxScore));
  params.set("hits", input.hits.map((hit) => (hit ? "1" : "0")).join(","));
  params.set("streak", String(input.streak ?? 0));
  return `/api/share-card/result?${params.toString()}`;
}

export function transectResultShareCardPath(input: {
  puzzleNumber: number;
  practice?: boolean;
  score: number;
  maxScore: number;
  scores: number[];
  hits: boolean[];
  deltas: number[];
  origin?: string;
}): string {
  const params = new URLSearchParams();
  params.set("mode", "transect");
  params.set("n", String(input.puzzleNumber));
  if (input.practice) params.set("practice", "1");
  params.set("score", String(input.score));
  params.set("max", String(input.maxScore));
  params.set("scores", input.scores.map((score) => String(Math.round(score))).join(","));
  params.set("hits", input.hits.map((hit) => (hit ? "1" : "0")).join(","));
  params.set("delta", input.deltas.map((delta) => String(Math.round(delta))).join(","));
  return `/api/share-card/result?${params.toString()}`;
}

export function connectionsShareRowsFromGuesses(
  guesses: ReadonlyArray<{ speciesIds: readonly string[] }>,
  groupForSpecies: (speciesId: string) => { tier: ConnectionsTier } | null,
): ConnectionsTier[][] {
  return guesses.map((guess) =>
    guess.speciesIds.slice(0, 4).map((speciesId) => groupForSpecies(speciesId)?.tier ?? 1),
  );
}

export { CONNECTIONS_TIER_META };
