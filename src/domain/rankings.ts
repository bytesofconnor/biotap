import { MIN_PERCENTILE_SAMPLE } from "./percentile";
import { parsePlayerKey } from "./playerKey";

const DAILY_MAX_SCORE = 1000;
const DAILY_MULTIPLIERS = [1, 1, 2, 3, 3] as const;

export const RANKING_MODES = ["daily", "birds"] as const;
export const RANKING_SCOPES = ["individuals", "groups"] as const;
export const RANKING_PERIODS = ["day", "month", "all"] as const;
export const RANKING_SORTS = ["points", "avg", "streak"] as const;

export type RankingMode = (typeof RANKING_MODES)[number];
export type RankingScope = (typeof RANKING_SCOPES)[number];
export type RankingPeriod = (typeof RANKING_PERIODS)[number];
export type RankingSort = (typeof RANKING_SORTS)[number];

export const DISPLAY_NAME_PUBLIC_MAX = 24;
export const GROUP_LADDER_MIN_ACTIVE = 2;
export const GROUP_MONTH_MIN_RUNS = 3;
export const GROUP_ALLTIME_MIN_RUNS = 5;
export const MONTH_AVG_MIN_DAYS = 3;
export const CAREER_AVG_MIN_DAYS = 5;
export const GROUP_MEMBER_CAP = 20;
export const RANKINGS_PAGE_DEFAULT = 50;
export const RANKINGS_PAGE_CAP = 100;
export const MAX_PIN_DISTANCE_KM = 20040;
export const ROUND_COUNT = 5;
export const ALL_TIME_PERIOD_KEY = "all";
export const DAY_HISTORY_LIMIT = 30;
export const MONTH_HISTORY_LIMIT = 12;
export const ALLTIME_HISTORY_LIMIT = 30;

const DATE_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_KEY_RE = /^(\d{4})-(\d{2})$/;
const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;
const EMAIL_LIKE_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type RankDeltaKind = "up" | "down" | "same" | "new";

export type RankDelta = {
  kind: RankDeltaKind;
  label: string;
  places: number | null;
};

export type OfficialRoundGuess = {
  lng: number;
  lat: number;
  distanceKm: number;
  speciesId?: string;
  points?: number;
  percent?: number;
  insideRange?: boolean;
  instinctCorrect?: boolean;
  whyHereOutcome?: "correct" | "wrong" | "skipped";
};

export type OfficialRunInput = {
  dateKey: string;
  mode: string;
  totalScore: number;
  roundScores: number[];
  roundGuesses?: OfficialRoundGuess[];
  completedAt: string;
  source?: "official" | "archive";
  puzzleSpeciesIds?: string[];
};

export type ScoreValidationResult =
  | { ok: true; exactCount: number; totalScore: number }
  | { ok: false; reason: string };

export type IndividualDayStanding = {
  playerKey: string;
  score: number;
  exactCount: number;
  completedAt: string;
};

export type IndividualMonthStanding = {
  playerKey: string;
  totalPoints: number;
  avgPerDay: number;
  daysPlayed: number;
  exactCount: number;
};

export type IndividualAllTimeStanding = {
  playerKey: string;
  totalPoints: number;
  careerAvg: number;
  daysPlayed: number;
  bestScore: number;
  bestStreak: number;
};

export type GroupMemberScore = {
  playerKey: string;
  score: number | null;
};

export type GroupDayAggregate = {
  activeCount: number;
  memberCount: number;
  totalPoints: number;
  activeAvg: number | null;
  eligible: boolean;
};

export type GroupPeriodAggregate = {
  activeCount: number;
  memberCount: number;
  totalRuns: number;
  meanAvg: number | null;
  eligible: boolean;
};

export type RankingsRow = {
  rank: number;
  delta: string;
  displayName: string;
  playerKey?: string;
  groupId?: string;
  scoreTier: string | null;
  activeLabel: string | null;
  primaryScore: number;
  secondaryMetric: string;
  percentile: number | null;
};

export type RankingsHistoryPoint = {
  periodKey: string;
  rank: number | null;
  percentile: number | null;
  score: number | null;
};

export type RankingsViewer = {
  playerKey: string;
  displayName: string;
  rank: number | null;
  percentile: number | null;
  delta: string;
  primaryScore: number | null;
  daysPlayed: number | null;
  listed: boolean;
  invitePrompt: string | null;
};

export type RankingsResponse = {
  live: boolean;
  reason: string | null;
  scope: RankingScope;
  period: RankingPeriod;
  periodKey: string;
  mode: RankingMode;
  sort: RankingSort;
  totalRanked: number;
  percentilePublished: boolean;
  rows: RankingsRow[];
  history: RankingsHistoryPoint[];
  viewer: RankingsViewer | null;
};

export type RankingsQuery = {
  scope: RankingScope;
  period: RankingPeriod;
  periodKey: string;
  mode: RankingMode;
  sort: RankingSort;
  playerKey: string | null;
  groupId: string | null;
  limit: number;
};

export function utcDateKey(now: Date = new Date()): string {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const day = String(now.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function dateKey(now: Date = new Date()): string {
  return utcDateKey(now);
}

export function monthKey(input: string | Date = new Date()): string {
  if (typeof input === "string") {
    if (isValidMonthKey(input)) return input;
    if (isValidDateKey(input)) return input.slice(0, 7);
    throw new Error(`Invalid month source: ${input}`);
  }
  return utcDateKey(input).slice(0, 7);
}

export function isValidDateKey(value: string): boolean {
  const match = DATE_KEY_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day
  );
}

export function isValidMonthKey(value: string): boolean {
  const match = MONTH_KEY_RE.exec(value);
  if (!match) return false;
  const month = Number(match[2]);
  return month >= 1 && month <= 12;
}

export function prevDateKey(key: string): string {
  if (!isValidDateKey(key)) throw new Error(`Invalid dateKey: ${key}`);
  const parsed = new Date(`${key}T00:00:00.000Z`);
  parsed.setUTCDate(parsed.getUTCDate() - 1);
  return utcDateKey(parsed);
}

export function nextDateKey(key: string): string {
  if (!isValidDateKey(key)) throw new Error(`Invalid dateKey: ${key}`);
  const parsed = new Date(`${key}T00:00:00.000Z`);
  parsed.setUTCDate(parsed.getUTCDate() + 1);
  return utcDateKey(parsed);
}

export function prevMonthKey(key: string): string {
  if (!isValidMonthKey(key)) throw new Error(`Invalid monthKey: ${key}`);
  const year = Number(key.slice(0, 4));
  const month = Number(key.slice(5, 7));
  const parsed = new Date(Date.UTC(year, month - 2, 1));
  return `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function utcPlus14DateKey(now: Date = new Date()): string {
  return utcDateKey(new Date(now.getTime() + 14 * 60 * 60 * 1000));
}

export function isFutureDateKey(key: string, now: Date = new Date()): boolean {
  if (!isValidDateKey(key)) return true;
  return key > utcPlus14DateKey(now);
}

export function defaultPeriodKey(period: RankingPeriod, now: Date = new Date()): string {
  if (period === "day") return utcDateKey(now);
  if (period === "month") return monthKey(now);
  return ALL_TIME_PERIOD_KEY;
}

export function isValidPeriodKey(period: RankingPeriod, periodKey: string): boolean {
  if (period === "day") return isValidDateKey(periodKey);
  if (period === "month") return isValidMonthKey(periodKey);
  return periodKey === ALL_TIME_PERIOD_KEY;
}

export function continuousRankPercentile(rank: number, totalRanked: number): number | null {
  if (!Number.isFinite(rank) || !Number.isFinite(totalRanked)) return null;
  if (totalRanked < MIN_PERCENTILE_SAMPLE) return null;
  if (rank < 1 || rank > totalRanked) return null;
  if (totalRanked === 1) return 100;
  return Math.round(((totalRanked - rank) / (totalRanked - 1)) * 100);
}

export function formatRankDelta(currentRank: number | null, previousRank: number | null | undefined): RankDelta {
  if (currentRank == null) {
    return { kind: "same", label: "—", places: null };
  }
  if (previousRank == null) {
    return { kind: "new", label: "NEW", places: null };
  }
  const places = previousRank - currentRank;
  if (places > 0) return { kind: "up", label: `▲ ${places}`, places };
  if (places < 0) return { kind: "down", label: `▼ ${Math.abs(places)}`, places };
  return { kind: "same", label: "—", places: 0 };
}

export function roundMaxScore(roundIndex: number): number {
  const multiplier = DAILY_MULTIPLIERS[roundIndex] ?? 1;
  return 100 * multiplier;
}

export function isValidLatLng(lat: number, lng: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

export function countExactFinds(
  roundGuesses: Array<{ percent?: number; insideRange?: boolean }> | undefined,
  roundScores: number[],
): number {
  if (roundGuesses && roundGuesses.length === ROUND_COUNT) {
    return roundGuesses.filter((guess) => (guess.percent ?? 0) >= 95 || guess.insideRange === true).length;
  }
  return roundScores.filter((score, index) => score >= Math.round(roundMaxScore(index) * 0.95)).length;
}

export function validateOfficialRun(input: OfficialRunInput, now: Date = new Date()): ScoreValidationResult {
  if (input.mode !== "daily" && input.mode !== "birds" && input.mode !== "archive") {
    return { ok: false, reason: "mode_invalid" };
  }
  if (!isValidDateKey(input.dateKey)) return { ok: false, reason: "date_invalid" };
  if (isFutureDateKey(input.dateKey, now)) return { ok: false, reason: "date_future" };
  if (!Array.isArray(input.roundScores) || input.roundScores.length !== ROUND_COUNT) {
    return { ok: false, reason: "rounds_invalid" };
  }

  let sum = 0;
  for (let index = 0; index < ROUND_COUNT; index += 1) {
    const score = input.roundScores[index];
    if (typeof score !== "number" || !Number.isFinite(score) || !Number.isInteger(score)) {
      return { ok: false, reason: "round_score_invalid" };
    }
    if (score < 0 || score > roundMaxScore(index)) {
      return { ok: false, reason: "round_score_bounds" };
    }
    sum += score;
  }

  if (!Number.isInteger(input.totalScore) || input.totalScore !== sum) {
    return { ok: false, reason: "sum_mismatch" };
  }
  if (input.totalScore < 0 || input.totalScore > DAILY_MAX_SCORE) {
    return { ok: false, reason: "total_bounds" };
  }

  if (input.roundGuesses) {
    if (input.roundGuesses.length !== ROUND_COUNT) return { ok: false, reason: "guesses_invalid" };
    for (let index = 0; index < ROUND_COUNT; index += 1) {
      const guess = input.roundGuesses[index];
      if (!guess || !isValidLatLng(guess.lat, guess.lng)) return { ok: false, reason: "latlng_invalid" };
      if (!Number.isFinite(guess.distanceKm) || guess.distanceKm < 0 || guess.distanceKm > MAX_PIN_DISTANCE_KM) {
        return { ok: false, reason: "distance_invalid" };
      }
      if (typeof guess.points === "number" && guess.points !== input.roundScores[index]) {
        return { ok: false, reason: "round_points_mismatch" };
      }
    }
    if (input.puzzleSpeciesIds && input.puzzleSpeciesIds.length === ROUND_COUNT) {
      for (let index = 0; index < ROUND_COUNT; index += 1) {
        const speciesId = input.roundGuesses[index]?.speciesId;
        if (speciesId && speciesId !== input.puzzleSpeciesIds[index]) {
          return { ok: false, reason: "puzzle_species_mismatch" };
        }
      }
    }
  }

  if (Number.isNaN(Date.parse(input.completedAt))) return { ok: false, reason: "completed_at_invalid" };

  return {
    ok: true,
    exactCount: countExactFinds(input.roundGuesses, input.roundScores),
    totalScore: input.totalScore,
  };
}

export function compareDayStandings(a: IndividualDayStanding, b: IndividualDayStanding): number {
  if (b.score !== a.score) return b.score - a.score;
  if (b.exactCount !== a.exactCount) return b.exactCount - a.exactCount;
  const time = a.completedAt.localeCompare(b.completedAt);
  if (time !== 0) return time;
  return a.playerKey.localeCompare(b.playerKey);
}

export function compareMonthStandings(
  a: IndividualMonthStanding,
  b: IndividualMonthStanding,
  sort: RankingSort = "points",
): number {
  if (sort === "avg") {
    if (b.avgPerDay !== a.avgPerDay) return b.avgPerDay - a.avgPerDay;
    if (b.daysPlayed !== a.daysPlayed) return b.daysPlayed - a.daysPlayed;
    if (b.exactCount !== a.exactCount) return b.exactCount - a.exactCount;
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    return a.playerKey.localeCompare(b.playerKey);
  }
  if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
  if (b.avgPerDay !== a.avgPerDay) return b.avgPerDay - a.avgPerDay;
  if (b.daysPlayed !== a.daysPlayed) return b.daysPlayed - a.daysPlayed;
  if (b.exactCount !== a.exactCount) return b.exactCount - a.exactCount;
  return a.playerKey.localeCompare(b.playerKey);
}

export function compareAllTimeStandings(
  a: IndividualAllTimeStanding,
  b: IndividualAllTimeStanding,
  sort: RankingSort = "points",
): number {
  if (sort === "avg") {
    if (b.careerAvg !== a.careerAvg) return b.careerAvg - a.careerAvg;
    if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
    if (b.bestStreak !== a.bestStreak) return b.bestStreak - a.bestStreak;
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    return a.playerKey.localeCompare(b.playerKey);
  }
  if (sort === "streak") {
    if (b.bestStreak !== a.bestStreak) return b.bestStreak - a.bestStreak;
    if (b.careerAvg !== a.careerAvg) return b.careerAvg - a.careerAvg;
    if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    return a.playerKey.localeCompare(b.playerKey);
  }
  if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
  if (b.careerAvg !== a.careerAvg) return b.careerAvg - a.careerAvg;
  if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
  if (b.bestStreak !== a.bestStreak) return b.bestStreak - a.bestStreak;
  return a.playerKey.localeCompare(b.playerKey);
}

export function monthAvgEligible(daysPlayed: number): boolean {
  return daysPlayed >= MONTH_AVG_MIN_DAYS;
}

export function careerAvgEligible(daysPlayed: number): boolean {
  return daysPlayed >= CAREER_AVG_MIN_DAYS;
}

export function groupDayAggregate(members: GroupMemberScore[], memberCount = members.length): GroupDayAggregate {
  const active = members.filter((member) => typeof member.score === "number");
  const totalPoints = active.reduce((sum, member) => sum + (member.score ?? 0), 0);
  const activeCount = active.length;
  const activeAvg = activeCount === 0 ? null : Math.round((totalPoints / activeCount) * 10) / 10;
  return {
    activeCount,
    memberCount,
    totalPoints,
    activeAvg,
    eligible: activeCount >= GROUP_LADDER_MIN_ACTIVE,
  };
}

export function groupPeriodAggregate(
  memberAverages: Array<number | null>,
  totalRuns: number,
  period: "month" | "all",
  memberCount = memberAverages.length,
): GroupPeriodAggregate {
  const active = memberAverages.filter((value): value is number => typeof value === "number");
  const activeCount = active.length;
  const meanAvg =
    activeCount === 0 ? null : Math.round((active.reduce((sum, value) => sum + value, 0) / activeCount) * 10) / 10;
  const minRuns = period === "month" ? GROUP_MONTH_MIN_RUNS : GROUP_ALLTIME_MIN_RUNS;
  return {
    activeCount,
    memberCount,
    totalRuns,
    meanAvg,
    eligible: activeCount >= GROUP_LADDER_MIN_ACTIVE && totalRuns >= minRuns,
  };
}

export function activeLabel(activeCount: number, memberCount: number): string {
  return `${activeCount}/${memberCount} active`;
}

function padNumber(value: number, width: number): string {
  const clamped = Math.max(0, Math.round(value));
  return String(clamped).padStart(width, "0");
}

function invertCompletedAt(completedAt: string): string {
  const ms = Date.parse(completedAt);
  const safe = Number.isFinite(ms) ? ms : 0;
  const inverted = Math.max(0, 9_999_999_999_999 - safe);
  return String(inverted).padStart(13, "0");
}

export function daySortKey(standing: Pick<IndividualDayStanding, "score" | "exactCount" | "completedAt">): string {
  return `${padNumber(standing.score, 4)}${padNumber(standing.exactCount, 2)}${invertCompletedAt(standing.completedAt)}`;
}

export function monthPointsSortKey(standing: IndividualMonthStanding): string {
  return `${padNumber(standing.totalPoints, 8)}${padNumber(standing.avgPerDay * 10, 5)}${padNumber(standing.daysPlayed, 2)}${padNumber(standing.exactCount, 4)}`;
}

export function monthAvgSortKey(standing: IndividualMonthStanding): string {
  return `${padNumber(standing.avgPerDay * 10, 5)}${padNumber(standing.daysPlayed, 2)}${padNumber(standing.exactCount, 4)}${padNumber(standing.totalPoints, 8)}`;
}

export function allTimePointsSortKey(standing: IndividualAllTimeStanding): string {
  return `${padNumber(standing.totalPoints, 10)}${padNumber(standing.careerAvg * 10, 5)}${padNumber(standing.bestScore, 4)}${padNumber(standing.bestStreak, 4)}`;
}

export function allTimeAvgSortKey(standing: IndividualAllTimeStanding): string {
  return `${padNumber(standing.careerAvg * 10, 5)}${padNumber(standing.bestScore, 4)}${padNumber(standing.bestStreak, 4)}${padNumber(standing.totalPoints, 10)}`;
}

export function allTimeStreakSortKey(standing: IndividualAllTimeStanding): string {
  return `${padNumber(standing.bestStreak, 4)}${padNumber(standing.careerAvg * 10, 5)}${padNumber(standing.bestScore, 4)}${padNumber(standing.totalPoints, 10)}`;
}

export function groupSortKey(primary: number, activeCount: number, totalPoints: number): string {
  return `${padNumber(primary * 10, 6)}${padNumber(activeCount, 2)}${padNumber(totalPoints, 8)}`;
}

export function hashPlayerKey(playerKey: string): string {
  let hash = 2166136261;
  for (let i = 0; i < playerKey.length; i += 1) {
    hash ^= playerKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(4, "0").slice(-4);
}

export function defaultPublicDisplayName(playerKey: string): string {
  return `Naturalist #${hashPlayerKey(playerKey)}`;
}

export function sanitizePublicDisplayName(value: string | null | undefined, playerKey: string): string {
  const stripped = (value ?? "").replace(CONTROL_CHARS_RE, "").replace(/\s+/g, " ").trim();
  if (!stripped || EMAIL_LIKE_RE.test(stripped)) return defaultPublicDisplayName(playerKey);
  return stripped.slice(0, DISPLAY_NAME_PUBLIC_MAX);
}

export function isRankingMode(value: string | null): value is RankingMode {
  return value === "daily" || value === "birds";
}

export function isRankingScope(value: string | null): value is RankingScope {
  return value === "individuals" || value === "groups";
}

export function isRankingPeriod(value: string | null): value is RankingPeriod {
  return value === "day" || value === "month" || value === "all";
}

export function isRankingSort(value: string | null): value is RankingSort {
  return value === "points" || value === "avg" || value === "streak";
}

export function allowedSorts(period: RankingPeriod, scope: RankingScope): RankingSort[] {
  if (scope === "groups" || period === "day") return ["points"];
  if (period === "month") return ["points", "avg"];
  return ["points", "avg", "streak"];
}

export function parseRankingsQuery(
  params: URLSearchParams,
  now: Date = new Date(),
): { ok: true; query: RankingsQuery } | { ok: false; reason: string } {
  const scopeParam = params.get("scope");
  const periodParam = params.get("period");
  const modeParam = params.get("mode");
  const sortParam = params.get("sort");
  const periodKeyParam = params.get("periodKey");
  const playerKeyParam = params.get("playerKey");
  const groupIdParam = params.get("groupId");
  const limitParam = params.get("limit");

  const scope = scopeParam == null || scopeParam === "" ? "individuals" : scopeParam;
  const period = periodParam == null || periodParam === "" ? "day" : periodParam;
  const mode = modeParam == null || modeParam === "" ? "daily" : modeParam;
  const sort = sortParam == null || sortParam === "" ? "points" : sortParam;

  if (!isRankingScope(scope)) return { ok: false, reason: "scope_invalid" };
  if (!isRankingPeriod(period)) return { ok: false, reason: "period_invalid" };
  if (!isRankingMode(mode)) return { ok: false, reason: "mode_invalid" };
  if (!isRankingSort(sort)) return { ok: false, reason: "sort_invalid" };
  if (!allowedSorts(period, scope).includes(sort)) return { ok: false, reason: "sort_not_allowed" };

  const periodKey = periodKeyParam == null || periodKeyParam === "" ? defaultPeriodKey(period, now) : periodKeyParam;
  if (!isValidPeriodKey(period, periodKey)) return { ok: false, reason: "period_key_invalid" };
  if (period === "day" && isFutureDateKey(periodKey, now)) return { ok: false, reason: "period_key_future" };

  let limit = RANKINGS_PAGE_DEFAULT;
  if (limitParam != null && limitParam !== "") {
    const parsed = Number(limitParam);
    if (!Number.isInteger(parsed) || parsed < 1) return { ok: false, reason: "limit_invalid" };
    limit = Math.min(parsed, RANKINGS_PAGE_CAP);
  }

  const playerKey = playerKeyParam && playerKeyParam.trim() ? parsePlayerKey(playerKeyParam) : null;
  if (playerKeyParam && playerKeyParam.trim() && !playerKey) return { ok: false, reason: "player_key_invalid" };
  const groupId = groupIdParam && groupIdParam.trim() ? groupIdParam.trim().slice(0, 80) : null;

  return {
    ok: true,
    query: { scope, period, periodKey, mode, sort, playerKey, groupId, limit },
  };
}

export function emptyRankingsResponse(
  query: RankingsQuery,
  reason: string,
): RankingsResponse {
  return {
    live: false,
    reason,
    scope: query.scope,
    period: query.period,
    periodKey: query.periodKey,
    mode: query.mode,
    sort: query.sort,
    totalRanked: 0,
    percentilePublished: false,
    rows: [],
    history: [],
    viewer: null,
  };
}

export function recentDateKeys(count: number, now: Date = new Date()): string[] {
  const keys: string[] = [];
  let cursor = utcDateKey(now);
  for (let i = 0; i < count; i += 1) {
    keys.push(cursor);
    cursor = prevDateKey(cursor);
  }
  return keys;
}

export function recentMonthKeys(count: number, now: Date = new Date()): string[] {
  const keys: string[] = [];
  let cursor = monthKey(now);
  for (let i = 0; i < count; i += 1) {
    keys.push(cursor);
    cursor = prevMonthKey(cursor);
  }
  return keys;
}
