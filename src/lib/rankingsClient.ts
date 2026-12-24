import { rankForScore } from "@/domain/ranks";
import {
  CAREER_AVG_MIN_DAYS,
  MONTH_AVG_MIN_DAYS,
  formatRankDelta,
  monthKey,
  utcDateKey,
  type RankingMode,
  type RankingPeriod,
  type RankingScope,
  type RankingSort,
  type RankingsHistoryPoint,
  type RankingsResponse,
} from "@/domain/rankings";
import type { RunResult } from "@/domain/types";

export type PersonalPeriodRecord = {
  period: RankingPeriod;
  periodKey: string;
  mode: RankingMode;
  primaryScore: number | null;
  totalPoints: number;
  avgPerDay: number | null;
  daysPlayed: number;
  bestScore: number | null;
  bestStreak: number;
  exactCount: number;
  scoreTier: string | null;
  eligibleAvg: boolean;
};

export type PersonalTrendPoint = {
  periodKey: string;
  score: number;
  tier: string;
};

function officialRuns(runs: RunResult[], mode: RankingMode): RunResult[] {
  return runs.filter((run) => {
    if (!Array.isArray(run.guesses) || run.guesses.length !== 5) return false;
    if (mode === "birds") return run.mode === "birds";
    return run.mode === "daily" || run.mode === "archive";
  });
}

function exactCountForRun(run: RunResult): number {
  return run.guesses.filter((guess) => guess.percent >= 95 || guess.insideRange).length;
}

function bestStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const unique = [...new Set(dates)].sort();
  let best = 1;
  let current = 1;
  for (let i = 1; i < unique.length; i += 1) {
    const prev = unique[i - 1]!;
    const next = unique[i]!;
    const prevMs = Date.parse(`${prev}T00:00:00.000Z`);
    const nextMs = Date.parse(`${next}T00:00:00.000Z`);
    if (nextMs - prevMs === 86_400_000) {
      current += 1;
      best = Math.max(best, current);
    } else {
      current = 1;
    }
  }
  return best;
}

export function buildPersonalPeriodRecord(
  runs: RunResult[],
  mode: RankingMode,
  period: RankingPeriod,
  periodKey: string,
): PersonalPeriodRecord {
  const official = officialRuns(runs, mode);
  if (period === "day") {
    const run = official.find((entry) => entry.date === periodKey) ?? null;
    return {
      period,
      periodKey,
      mode,
      primaryScore: run?.totalScore ?? null,
      totalPoints: run?.totalScore ?? 0,
      avgPerDay: run?.totalScore ?? null,
      daysPlayed: run ? 1 : 0,
      bestScore: run?.totalScore ?? null,
      bestStreak: run ? 1 : 0,
      exactCount: run ? exactCountForRun(run) : 0,
      scoreTier: run ? rankForScore(run.totalScore).title : null,
      eligibleAvg: false,
    };
  }

  const scoped =
    period === "month" ? official.filter((run) => monthKey(run.date) === periodKey) : official;
  const daysPlayed = scoped.length;
  const totalPoints = scoped.reduce((sum, run) => sum + run.totalScore, 0);
  const avgPerDay = daysPlayed === 0 ? null : Math.round((totalPoints / daysPlayed) * 10) / 10;
  const bestScore = daysPlayed === 0 ? null : Math.max(...scoped.map((run) => run.totalScore));
  const exactCount = scoped.reduce((sum, run) => sum + exactCountForRun(run), 0);
  const minDays = period === "month" ? MONTH_AVG_MIN_DAYS : CAREER_AVG_MIN_DAYS;
  return {
    period,
    periodKey,
    mode,
    primaryScore: period === "all" || period === "month" ? (daysPlayed ? totalPoints : null) : null,
    totalPoints,
    avgPerDay,
    daysPlayed,
    bestScore,
    bestStreak: bestStreak(scoped.map((run) => run.date)),
    exactCount,
    scoreTier: bestScore == null ? null : rankForScore(bestScore).title,
    eligibleAvg: daysPlayed >= minDays,
  };
}

export function buildPersonalTrend(
  runs: RunResult[],
  mode: RankingMode,
  period: RankingPeriod,
  periodKey: string,
): PersonalTrendPoint[] {
  const official = officialRuns(runs, mode).slice().sort((a, b) => a.date.localeCompare(b.date));
  if (period === "day") {
    return official.slice(-30).map((run) => ({
      periodKey: run.date,
      score: run.totalScore,
      tier: rankForScore(run.totalScore).title,
    }));
  }
  if (period === "month") {
    const months = new Map<string, number>();
    for (const run of official) {
      const key = monthKey(run.date);
      months.set(key, (months.get(key) ?? 0) + run.totalScore);
    }
    return [...months.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([key, score]) => ({ periodKey: key, score, tier: rankForScore(Math.min(1000, score)).title }));
  }
  void periodKey;
  let running = 0;
  return official.slice(-30).map((run) => {
    running += run.totalScore;
    return { periodKey: run.date, score: running, tier: rankForScore(run.totalScore).title };
  });
}

export function personalHistoryAsRankHistory(points: PersonalTrendPoint[]): RankingsHistoryPoint[] {
  return points.map((point) => ({
    periodKey: point.periodKey,
    rank: null,
    percentile: null,
    score: point.score,
  }));
}

export async function fetchRankings(params: {
  scope: RankingScope;
  period: RankingPeriod;
  periodKey: string;
  mode: RankingMode;
  sort: RankingSort;
  playerKey?: string | null;
  groupId?: string | null;
  limit?: number;
}): Promise<RankingsResponse> {
  const search = new URLSearchParams({
    scope: params.scope,
    period: params.period,
    periodKey: params.periodKey,
    mode: params.mode,
    sort: params.sort,
    limit: String(params.limit ?? 50),
  });
  if (params.playerKey) search.set("playerKey", params.playerKey);
  if (params.groupId) search.set("groupId", params.groupId);
  const response = await fetch(`/api/biotap/rankings?${search.toString()}`);
  if (!response.ok) {
    throw new Error("rankings_request_failed");
  }
  return (await response.json()) as RankingsResponse;
}

export function defaultRankingsPeriodKey(period: RankingPeriod, now: Date = new Date()): string {
  if (period === "day") return utcDateKey(now);
  if (period === "month") return monthKey(now);
  return "all";
}

export { formatRankDelta };
