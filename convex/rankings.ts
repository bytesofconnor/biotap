import { paginationOptsValidator, type PaginationResult } from "convex/server";
import { v } from "convex/values";
import {
  ALL_TIME_PERIOD_KEY,
  CAREER_AVG_MIN_DAYS,
  GROUP_MEMBER_CAP,
  MONTH_AVG_MIN_DAYS,
  RANKINGS_PAGE_CAP,
  activeLabel,
  allTimeAvgSortKey,
  allTimePointsSortKey,
  allTimeStreakSortKey,
  continuousRankPercentile,
  daySortKey,
  defaultPublicDisplayName,
  formatRankDelta,
  groupDayAggregate,
  groupPeriodAggregate,
  groupSortKey,
  isValidDateKey,
  isValidPeriodKey,
  monthAvgSortKey,
  monthKey,
  monthPointsSortKey,
  prevDateKey,
  prevMonthKey,
  sanitizePublicDisplayName,
  utcDateKey,
  validateOfficialRun,
  type RankingMode,
  type RankingPeriod,
  type RankingScope,
  type RankingSort,
} from "../src/domain/rankings";
import {
  computePercentile,
  emptyHistogram,
  bucketIndexForScore,
} from "../src/domain/percentile";
import { instinctFromWhyHere } from "../src/domain/speciesStats";
import { assertOptionalPlayerKey, assertPlayerKey } from "./lib/validate";
import { recordSpeciesGuesses } from "./speciesStats";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";

const modeValidator = v.union(v.literal("daily"), v.literal("birds"));
const periodValidator = v.union(v.literal("day"), v.literal("month"), v.literal("all"));
const scopeValidator = v.union(v.literal("individuals"), v.literal("groups"));
const sortValidator = v.union(v.literal("points"), v.literal("avg"), v.literal("streak"));
const sourceValidator = v.union(v.literal("official"), v.literal("archive"));

const RANK_SCAN_CAP = 1000;
const SNAPSHOT_PAGE = 100;

const roundGuessValidator = v.object({
  lng: v.number(),
  lat: v.number(),
  distanceKm: v.number(),
  speciesId: v.optional(v.string()),
  points: v.optional(v.number()),
  percent: v.optional(v.number()),
  insideRange: v.optional(v.boolean()),
  instinctCorrect: v.optional(v.boolean()),
  whyHereOutcome: v.optional(v.union(v.literal("correct"), v.literal("wrong"), v.literal("skipped"))),
});

function storedRoundGuesses(
  guesses:
    | Array<{
        lng: number;
        lat: number;
        distanceKm: number;
        speciesId?: string;
        points?: number;
        percent?: number;
        instinctCorrect?: boolean;
        whyHereOutcome?: "correct" | "wrong" | "skipped";
      }>
    | undefined,
) {
  return guesses?.map((guess) => {
    const instinct =
      typeof guess.instinctCorrect === "boolean"
        ? { instinctAsked: true, instinctCorrect: guess.instinctCorrect }
        : instinctFromWhyHere(guess.whyHereOutcome);
    return {
      lng: guess.lng,
      lat: guess.lat,
      distanceKm: guess.distanceKm,
      speciesId: guess.speciesId,
      points: guess.points,
      percent: guess.percent,
      instinctCorrect: instinct.instinctAsked ? instinct.instinctCorrect : undefined,
    };
  });
}

function instinctTotals(
  guesses:
    | Array<{
        instinctCorrect?: boolean;
        whyHereOutcome?: "correct" | "wrong" | "skipped";
      }>
    | undefined,
): { instinctScore: number; instinctTotal: number } {
  let instinctScore = 0;
  let instinctTotal = 0;
  for (const guess of guesses ?? []) {
    const instinct =
      typeof guess.instinctCorrect === "boolean"
        ? { instinctAsked: true, instinctCorrect: guess.instinctCorrect }
        : instinctFromWhyHere(guess.whyHereOutcome);
    if (!instinct.instinctAsked) continue;
    instinctTotal += 1;
    if (instinct.instinctCorrect) instinctScore += 1;
  }
  return { instinctScore, instinctTotal };
}

type BoardRef = {
  scope: RankingScope;
  mode: RankingMode;
  period: RankingPeriod;
  periodKey: string;
  sort: RankingSort;
};

async function getBoardTotal(ctx: QueryCtx | MutationCtx, board: BoardRef): Promise<number> {
  const stats = await ctx.db
    .query("rankingBoardStats")
    .withIndex("by_board", (q) =>
      q
        .eq("scope", board.scope)
        .eq("mode", board.mode)
        .eq("period", board.period)
        .eq("periodKey", board.periodKey)
        .eq("sort", board.sort),
    )
    .unique();
  return stats?.totalRanked ?? 0;
}

async function bumpBoardTotal(ctx: MutationCtx, board: BoardRef, delta: number): Promise<number> {
  const stats = await ctx.db
    .query("rankingBoardStats")
    .withIndex("by_board", (q) =>
      q
        .eq("scope", board.scope)
        .eq("mode", board.mode)
        .eq("period", board.period)
        .eq("periodKey", board.periodKey)
        .eq("sort", board.sort),
    )
    .unique();
  const next = Math.max(0, (stats?.totalRanked ?? 0) + delta);
  if (stats) {
    await ctx.db.patch("rankingBoardStats", stats._id, { totalRanked: next });
  } else if (delta !== 0) {
    await ctx.db.insert("rankingBoardStats", { ...board, totalRanked: next });
  }
  return next;
}

async function upsertProfile(
  ctx: MutationCtx,
  playerKey: string,
  displayName: string | undefined,
  userId: Id<"users"> | undefined,
  nowIso: string,
): Promise<string> {
  const cleaned = sanitizePublicDisplayName(displayName, playerKey);
  const existing = await ctx.db
    .query("playerProfiles")
    .withIndex("by_playerKey", (q) => q.eq("playerKey", playerKey))
    .unique();
  if (existing) {
    await ctx.db.patch("playerProfiles", existing._id, {
      displayName: displayName ? cleaned : existing.displayName,
      userId: userId ?? existing.userId,
      updatedAt: nowIso,
    });
    return displayName ? cleaned : existing.displayName;
  }
  await ctx.db.insert("playerProfiles", {
    playerKey,
    displayName: cleaned,
    userId,
    createdAt: nowIso,
    updatedAt: nowIso,
  });
  return cleaned;
}

async function findOfficialRun(
  ctx: MutationCtx,
  playerKey: string,
  dateKey: string,
  mode: RankingMode,
  userId: Id<"users"> | undefined,
  guestId: string | undefined,
) {
  const byPlayer = await ctx.db
    .query("dailyRuns")
    .withIndex("by_player_date_mode", (q) => q.eq("playerKey", playerKey).eq("dateKey", dateKey).eq("mode", mode))
    .unique();
  if (byPlayer) return byPlayer;
  if (userId) {
    const byUser = await ctx.db
      .query("dailyRuns")
      .withIndex("by_user_date_mode", (q) => q.eq("userId", userId).eq("dateKey", dateKey).eq("mode", mode))
      .unique();
    if (byUser) return byUser;
  }
  if (guestId) {
    return await ctx.db
      .query("dailyRuns")
      .withIndex("by_guest_date_mode", (q) => q.eq("guestId", guestId).eq("dateKey", dateKey).eq("mode", mode))
      .unique();
  }
  return null;
}

async function recordHistogram(ctx: MutationCtx, dateKey: string, mode: RankingMode, score: number): Promise<void> {
  const stats = await ctx.db
    .query("dailyStats")
    .withIndex("by_date_mode", (q) => q.eq("dateKey", dateKey).eq("mode", mode))
    .unique();
  const buckets = stats?.histogramBuckets ?? emptyHistogram();
  const index = bucketIndexForScore(score);
  buckets[index] = (buckets[index] ?? 0) + 1;
  const totalPlayers = (stats?.totalPlayers ?? 0) + 1;
  const avgScore = Math.round(((stats?.avgScore ?? 0) * (stats?.totalPlayers ?? 0) + score) / totalPlayers);
  if (stats) {
    await ctx.db.patch("dailyStats", stats._id, { histogramBuckets: buckets, totalPlayers, avgScore });
  } else {
    await ctx.db.insert("dailyStats", { dateKey, mode, histogramBuckets: buckets, totalPlayers, avgScore });
  }
}

async function loadEntry(
  ctx: QueryCtx | MutationCtx,
  playerKey: string,
  mode: RankingMode,
  period: RankingPeriod,
  periodKey: string,
) {
  return await ctx.db
    .query("leaderboardEntries")
    .withIndex("by_player_board", (q) =>
      q.eq("playerKey", playerKey).eq("mode", mode).eq("period", period).eq("periodKey", periodKey),
    )
    .unique();
}

function monthStanding(totalPoints: number, daysPlayed: number, exactCount: number) {
  const avgPerDay = daysPlayed === 0 ? 0 : Math.round((totalPoints / daysPlayed) * 10) / 10;
  return { totalPoints, daysPlayed, exactCount, avgPerDay };
}

async function upsertDayEntry(
  ctx: MutationCtx,
  args: {
    playerKey: string;
    displayName: string;
    mode: RankingMode;
    dateKey: string;
    score: number;
    exactCount: number;
    completedAt: string;
  },
): Promise<void> {
  const existing = await loadEntry(ctx, args.playerKey, args.mode, "day", args.dateKey);
  if (existing) return;
  const sortPoints = daySortKey({ score: args.score, exactCount: args.exactCount, completedAt: args.completedAt });
  await ctx.db.insert("leaderboardEntries", {
    playerKey: args.playerKey,
    displayName: args.displayName,
    mode: args.mode,
    period: "day",
    periodKey: args.dateKey,
    score: args.score,
    totalPoints: args.score,
    avgPerDay: args.score,
    careerAvg: args.score,
    daysPlayed: 1,
    exactCount: args.exactCount,
    bestScore: args.score,
    bestStreak: 1,
    currentStreak: 1,
    lastDateKey: args.dateKey,
    completedAt: args.completedAt,
    avgEligible: false,
    sortPoints,
    sortAvg: sortPoints,
    sortStreak: sortPoints,
  });
  await bumpBoardTotal(ctx, { scope: "individuals", mode: args.mode, period: "day", periodKey: args.dateKey, sort: "points" }, 1);
}

async function upsertMonthEntry(
  ctx: MutationCtx,
  args: {
    playerKey: string;
    displayName: string;
    mode: RankingMode;
    dateKey: string;
    score: number;
    exactCount: number;
    completedAt: string;
  },
): Promise<void> {
  const periodKey = monthKey(args.dateKey);
  const existing = await loadEntry(ctx, args.playerKey, args.mode, "month", periodKey);
  if (!existing) {
    const standing = monthStanding(args.score, 1, args.exactCount);
    await ctx.db.insert("leaderboardEntries", {
      playerKey: args.playerKey,
      displayName: args.displayName,
      mode: args.mode,
      period: "month",
      periodKey,
      score: standing.totalPoints,
      totalPoints: standing.totalPoints,
      avgPerDay: standing.avgPerDay,
      careerAvg: standing.avgPerDay,
      daysPlayed: 1,
      exactCount: standing.exactCount,
      bestScore: args.score,
      bestStreak: 1,
      currentStreak: 1,
      lastDateKey: args.dateKey,
      completedAt: args.completedAt,
      avgEligible: false,
      sortPoints: monthPointsSortKey({ playerKey: args.playerKey, ...standing }),
      sortAvg: monthAvgSortKey({ playerKey: args.playerKey, ...standing }),
      sortStreak: monthPointsSortKey({ playerKey: args.playerKey, ...standing }),
    });
    await bumpBoardTotal(ctx, { scope: "individuals", mode: args.mode, period: "month", periodKey, sort: "points" }, 1);
    return;
  }
  if (existing.lastDateKey === args.dateKey) return;
  const daysPlayed = existing.daysPlayed + 1;
  const totalPoints = existing.totalPoints + args.score;
  const exactCount = existing.exactCount + args.exactCount;
  const standing = monthStanding(totalPoints, daysPlayed, exactCount);
  const wasEligible = existing.avgEligible;
  const avgEligible = daysPlayed >= MONTH_AVG_MIN_DAYS;
  await ctx.db.patch("leaderboardEntries", existing._id, {
    displayName: args.displayName,
    score: standing.totalPoints,
    totalPoints: standing.totalPoints,
    avgPerDay: standing.avgPerDay,
    careerAvg: standing.avgPerDay,
    daysPlayed,
    exactCount,
    bestScore: Math.max(existing.bestScore, args.score),
    lastDateKey: args.dateKey,
    completedAt: args.completedAt,
    avgEligible,
    sortPoints: monthPointsSortKey({ playerKey: args.playerKey, ...standing }),
    sortAvg: monthAvgSortKey({ playerKey: args.playerKey, ...standing }),
    sortStreak: monthPointsSortKey({ playerKey: args.playerKey, ...standing }),
  });
  if (!wasEligible && avgEligible) {
    await bumpBoardTotal(ctx, { scope: "individuals", mode: args.mode, period: "month", periodKey, sort: "avg" }, 1);
  }
}

async function upsertAllTimeEntry(
  ctx: MutationCtx,
  args: {
    playerKey: string;
    displayName: string;
    mode: RankingMode;
    dateKey: string;
    score: number;
    exactCount: number;
    completedAt: string;
  },
): Promise<void> {
  const existing = await loadEntry(ctx, args.playerKey, args.mode, "all", ALL_TIME_PERIOD_KEY);
  if (!existing) {
    const standing = {
      playerKey: args.playerKey,
      totalPoints: args.score,
      careerAvg: args.score,
      daysPlayed: 1,
      bestScore: args.score,
      bestStreak: 1,
    };
    await ctx.db.insert("leaderboardEntries", {
      playerKey: args.playerKey,
      displayName: args.displayName,
      mode: args.mode,
      period: "all",
      periodKey: ALL_TIME_PERIOD_KEY,
      score: args.score,
      totalPoints: args.score,
      avgPerDay: args.score,
      careerAvg: args.score,
      daysPlayed: 1,
      exactCount: args.exactCount,
      bestScore: args.score,
      bestStreak: 1,
      currentStreak: 1,
      lastDateKey: args.dateKey,
      completedAt: args.completedAt,
      avgEligible: false,
      sortPoints: allTimePointsSortKey(standing),
      sortAvg: allTimeAvgSortKey(standing),
      sortStreak: allTimeStreakSortKey(standing),
    });
    await bumpBoardTotal(
      ctx,
      { scope: "individuals", mode: args.mode, period: "all", periodKey: ALL_TIME_PERIOD_KEY, sort: "points" },
      1,
    );
    await bumpBoardTotal(
      ctx,
      { scope: "individuals", mode: args.mode, period: "all", periodKey: ALL_TIME_PERIOD_KEY, sort: "streak" },
      1,
    );
    return;
  }
  if (existing.lastDateKey === args.dateKey) return;
  const daysPlayed = existing.daysPlayed + 1;
  const totalPoints = existing.totalPoints + args.score;
  const careerAvg = Math.round((totalPoints / daysPlayed) * 10) / 10;
  const currentStreak = existing.lastDateKey === prevDateKey(args.dateKey) ? existing.currentStreak + 1 : 1;
  const bestStreak = Math.max(existing.bestStreak, currentStreak);
  const bestScore = Math.max(existing.bestScore, args.score);
  const standing = {
    playerKey: args.playerKey,
    totalPoints,
    careerAvg,
    daysPlayed,
    bestScore,
    bestStreak,
  };
  const wasEligible = existing.avgEligible;
  const avgEligible = daysPlayed >= CAREER_AVG_MIN_DAYS;
  await ctx.db.patch("leaderboardEntries", existing._id, {
    displayName: args.displayName,
    score: totalPoints,
    totalPoints,
    avgPerDay: careerAvg,
    careerAvg,
    daysPlayed,
    exactCount: existing.exactCount + args.exactCount,
    bestScore,
    bestStreak,
    currentStreak,
    lastDateKey: args.dateKey,
    completedAt: args.completedAt,
    avgEligible,
    sortPoints: allTimePointsSortKey(standing),
    sortAvg: allTimeAvgSortKey(standing),
    sortStreak: allTimeStreakSortKey(standing),
  });
  if (!wasEligible && avgEligible) {
    await bumpBoardTotal(
      ctx,
      { scope: "individuals", mode: args.mode, period: "all", periodKey: ALL_TIME_PERIOD_KEY, sort: "avg" },
      1,
    );
  }
}

async function playerKeyForUser(ctx: QueryCtx | MutationCtx, userId: Id<"users">): Promise<string | null> {
  const profiles = await ctx.db
    .query("playerProfiles")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .take(2);
  return profiles[0]?.playerKey ?? null;
}

async function refreshGroupBoards(
  ctx: MutationCtx,
  userId: Id<"users"> | undefined,
  mode: RankingMode,
  dateKey: string,
  playerKey?: string,
): Promise<void> {
  const seen = new Set<string>();
  if (userId) {
    const memberships = await ctx.db
      .query("groupMembers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .take(GROUP_MEMBER_CAP);
    for (const membership of memberships) {
      if (seen.has(membership.groupId)) continue;
      seen.add(membership.groupId);
      await refreshOneGroup(ctx, membership.groupId, mode, dateKey);
    }
  }
  if (playerKey) {
    const memberships = await ctx.db
      .query("groupMembers")
      .withIndex("by_playerKey", (q) => q.eq("playerKey", playerKey))
      .take(GROUP_MEMBER_CAP);
    for (const membership of memberships) {
      if (seen.has(membership.groupId)) continue;
      seen.add(membership.groupId);
      await refreshOneGroup(ctx, membership.groupId, mode, dateKey);
    }
  }
}

async function refreshOneGroup(
  ctx: MutationCtx,
  groupId: Id<"groups">,
  mode: RankingMode,
  dateKey: string,
): Promise<void> {
  const group = await ctx.db.get("groups", groupId);
  if (!group) return;
  const members = await ctx.db
    .query("groupMembers")
    .withIndex("by_group", (q) => q.eq("groupId", groupId))
    .take(GROUP_MEMBER_CAP);
  const memberCount = members.length;
  const dayScores = [];
  const monthAvgs: Array<number | null> = [];
  const allAvgs: Array<number | null> = [];
  let monthRuns = 0;
  let allRuns = 0;
  const monthPeriod = monthKey(dateKey);

  for (const member of members) {
    const playerKey =
      member.playerKey ?? (member.userId ? await playerKeyForUser(ctx, member.userId) : null);
    if (!playerKey) {
      dayScores.push({ playerKey: member.userId ?? member._id, score: null });
      monthAvgs.push(null);
      allAvgs.push(null);
      continue;
    }
    const day = await loadEntry(ctx, playerKey, mode, "day", dateKey);
    const month = await loadEntry(ctx, playerKey, mode, "month", monthPeriod);
    const all = await loadEntry(ctx, playerKey, mode, "all", ALL_TIME_PERIOD_KEY);
    dayScores.push({ playerKey, score: day?.score ?? null });
    monthAvgs.push(month ? month.avgPerDay : null);
    allAvgs.push(all ? all.careerAvg : null);
    monthRuns += month?.daysPlayed ?? 0;
    allRuns += all?.daysPlayed ?? 0;
  }

  await upsertGroupEntry(ctx, {
    groupId,
    groupName: group.name,
    mode,
    period: "day",
    periodKey: dateKey,
    memberCount,
    aggregate: groupDayAggregate(dayScores, memberCount),
    totalRuns: dayScores.filter((row) => row.score != null).length,
    primaryScore: groupDayAggregate(dayScores, memberCount).activeAvg ?? 0,
  });

  const monthAgg = groupPeriodAggregate(monthAvgs, monthRuns, "month", memberCount);
  await upsertGroupEntry(ctx, {
    groupId,
    groupName: group.name,
    mode,
    period: "month",
    periodKey: monthPeriod,
    memberCount,
    aggregate: {
      activeCount: monthAgg.activeCount,
      memberCount,
      totalPoints: Math.round((monthAgg.meanAvg ?? 0) * monthAgg.activeCount),
      activeAvg: monthAgg.meanAvg,
      eligible: monthAgg.eligible,
    },
    totalRuns: monthRuns,
    primaryScore: monthAgg.meanAvg ?? 0,
  });

  const allAgg = groupPeriodAggregate(allAvgs, allRuns, "all", memberCount);
  await upsertGroupEntry(ctx, {
    groupId,
    groupName: group.name,
    mode,
    period: "all",
    periodKey: ALL_TIME_PERIOD_KEY,
    memberCount,
    aggregate: {
      activeCount: allAgg.activeCount,
      memberCount,
      totalPoints: Math.round((allAgg.meanAvg ?? 0) * allAgg.activeCount),
      activeAvg: allAgg.meanAvg,
      eligible: allAgg.eligible,
    },
    totalRuns: allRuns,
    primaryScore: allAgg.meanAvg ?? 0,
  });
}

async function upsertGroupEntry(
  ctx: MutationCtx,
  args: {
    groupId: Id<"groups">;
    groupName: string;
    mode: RankingMode;
    period: RankingPeriod;
    periodKey: string;
    memberCount: number;
    aggregate: {
      activeCount: number;
      memberCount: number;
      totalPoints: number;
      activeAvg: number | null;
      eligible: boolean;
    };
    totalRuns: number;
    primaryScore: number;
  },
): Promise<void> {
  const existing = await ctx.db
    .query("groupLeaderboardEntries")
    .withIndex("by_group_board", (q) =>
      q.eq("groupId", args.groupId).eq("mode", args.mode).eq("period", args.period).eq("periodKey", args.periodKey),
    )
    .unique();
  const sortKey = groupSortKey(args.primaryScore, args.aggregate.activeCount, args.aggregate.totalPoints);
  const payload = {
    groupId: args.groupId,
    groupName: args.groupName,
    mode: args.mode,
    period: args.period,
    periodKey: args.periodKey,
    activeCount: args.aggregate.activeCount,
    memberCount: args.memberCount,
    totalPoints: args.aggregate.totalPoints,
    totalRuns: args.totalRuns,
    primaryScore: args.primaryScore,
    eligible: args.aggregate.eligible,
    sortKey,
  };
  if (!existing) {
    await ctx.db.insert("groupLeaderboardEntries", payload);
    if (args.aggregate.eligible) {
      await bumpBoardTotal(
        ctx,
        { scope: "groups", mode: args.mode, period: args.period, periodKey: args.periodKey, sort: "points" },
        1,
      );
    }
    return;
  }
  await ctx.db.patch("groupLeaderboardEntries", existing._id, payload);
  if (!existing.eligible && args.aggregate.eligible) {
    await bumpBoardTotal(
      ctx,
      { scope: "groups", mode: args.mode, period: args.period, periodKey: args.periodKey, sort: "points" },
      1,
    );
  } else if (existing.eligible && !args.aggregate.eligible) {
    await bumpBoardTotal(
      ctx,
      { scope: "groups", mode: args.mode, period: args.period, periodKey: args.periodKey, sort: "points" },
      -1,
    );
  }
}

async function previousIndividualRank(
  ctx: QueryCtx,
  playerKey: string,
  mode: RankingMode,
  period: RankingPeriod,
  periodKey: string,
  snapshotPeriodKey: string,
): Promise<number | null> {
  const snapshot = await ctx.db
    .query("rankingSnapshots")
    .withIndex("by_player_history", (q) =>
      q.eq("playerKey", playerKey).eq("mode", mode).eq("period", period).eq("periodKey", snapshotPeriodKey),
    )
    .unique();
  return snapshot?.rank ?? null;
}

function snapshotKeyForDelta(period: RankingPeriod, periodKey: string, nowDateKey: string): string {
  if (period === "day") return prevDateKey(periodKey);
  if (period === "month") return prevMonthKey(periodKey);
  return prevDateKey(nowDateKey);
}

async function rankForIndividual(
  ctx: QueryCtx,
  entry: {
    sortPoints: string;
    sortAvg: string;
    sortStreak: string;
    avgEligible: boolean;
  },
  mode: RankingMode,
  period: RankingPeriod,
  periodKey: string,
  sort: RankingSort,
): Promise<number | null> {
  if (sort === "avg" && !entry.avgEligible) return null;
  const better =
    sort === "avg"
      ? await ctx.db
          .query("leaderboardEntries")
          .withIndex("by_board_avg", (q) =>
            q.eq("mode", mode).eq("period", period).eq("periodKey", periodKey).eq("avgEligible", true).gt("sortAvg", entry.sortAvg),
          )
          .take(RANK_SCAN_CAP)
      : sort === "streak"
        ? await ctx.db
            .query("leaderboardEntries")
            .withIndex("by_board_streak", (q) =>
              q.eq("mode", mode).eq("period", period).eq("periodKey", periodKey).gt("sortStreak", entry.sortStreak),
            )
            .take(RANK_SCAN_CAP)
        : await ctx.db
            .query("leaderboardEntries")
            .withIndex("by_board_points", (q) =>
              q.eq("mode", mode).eq("period", period).eq("periodKey", periodKey).gt("sortPoints", entry.sortPoints),
            )
            .take(RANK_SCAN_CAP);
  return better.length + 1;
}

export const submitOfficialDailyRun = mutation({
  args: {
    playerKey: v.string(),
    displayName: v.optional(v.string()),
    userId: v.optional(v.id("users")),
    guestId: v.optional(v.string()),
    dateKey: v.string(),
    mode: modeValidator,
    totalScore: v.number(),
    roundScores: v.array(v.number()),
    roundGuesses: v.optional(v.array(roundGuessValidator)),
    completedAt: v.string(),
    source: v.optional(sourceValidator),
  },
  returns: v.object({
    ok: v.boolean(),
    reason: v.union(v.string(), v.null()),
    firstFinish: v.boolean(),
    runId: v.union(v.id("dailyRuns"), v.null()),
  }),
  handler: async (ctx, args) => {
    let playerKey: string;
    try {
      playerKey = assertPlayerKey(args.playerKey);
    } catch {
      return { ok: false, reason: "player_key_required", firstFinish: false, runId: null };
    }
    let guestId: string | undefined;
    try {
      guestId = args.guestId ? assertOptionalPlayerKey(args.guestId) : undefined;
    } catch {
      return { ok: false, reason: "player_key_required", firstFinish: false, runId: null };
    }
    const source = args.source ?? "official";
    const puzzle = await ctx.db
      .query("dailyPuzzles")
      .withIndex("by_date_mode", (q) => q.eq("date", args.dateKey).eq("mode", args.mode))
      .unique();
    const validation = validateOfficialRun({
      dateKey: args.dateKey,
      mode: source === "archive" ? "archive" : args.mode,
      totalScore: args.totalScore,
      roundScores: args.roundScores,
      roundGuesses: args.roundGuesses,
      completedAt: args.completedAt,
      source,
      puzzleSpeciesIds: puzzle?.speciesIds,
    });
    if (!validation.ok) {
      return { ok: false, reason: validation.reason, firstFinish: false, runId: null };
    }

    const nowIso = new Date().toISOString();
    const userId = (await getAuthUserId(ctx)) ?? undefined;
    const displayName = await upsertProfile(ctx, playerKey, args.displayName, userId, nowIso);
    const existing = await findOfficialRun(ctx, playerKey, args.dateKey, args.mode, userId, guestId);

    if (source === "archive") {
      if (existing) {
        return { ok: true, reason: null, firstFinish: false, runId: existing._id };
      }
      const runId = await ctx.db.insert("dailyRuns", {
        userId,
        guestId,
        playerKey,
        dateKey: args.dateKey,
        mode: args.mode,
        totalScore: args.totalScore,
        roundScores: args.roundScores,
        roundGuesses: storedRoundGuesses(args.roundGuesses),
        completedAt: args.completedAt,
        source: "archive",
        serverVerified: true,
        exactCount: validation.exactCount,
        ...instinctTotals(args.roundGuesses),
      });
      return { ok: true, reason: null, firstFinish: false, runId };
    }

    if (existing && (existing.source ?? "official") === "official") {
      return { ok: true, reason: "first_finish_locked", firstFinish: false, runId: existing._id };
    }

    let runId = existing?._id;
    if (existing) {
      await ctx.db.patch("dailyRuns", existing._id, {
        playerKey,
        userId: userId ?? existing.userId,
        guestId: guestId ?? existing.guestId,
        totalScore: args.totalScore,
        roundScores: args.roundScores,
        roundGuesses: storedRoundGuesses(args.roundGuesses),
        completedAt: args.completedAt,
        source: "official",
        serverVerified: true,
        exactCount: validation.exactCount,
        ...instinctTotals(args.roundGuesses),
      });
    } else {
      runId = await ctx.db.insert("dailyRuns", {
        userId,
        guestId,
        playerKey,
        dateKey: args.dateKey,
        mode: args.mode,
        totalScore: args.totalScore,
        roundScores: args.roundScores,
        roundGuesses: storedRoundGuesses(args.roundGuesses),
        completedAt: args.completedAt,
        source: "official",
        serverVerified: true,
        exactCount: validation.exactCount,
        ...instinctTotals(args.roundGuesses),
      });
    }

    await recordHistogram(ctx, args.dateKey, args.mode, args.totalScore);
    if (args.roundGuesses) {
      await recordSpeciesGuesses(ctx, args.roundGuesses, args.completedAt);
    }
    const rollup = {
      playerKey,
      displayName,
      mode: args.mode,
      dateKey: args.dateKey,
      score: args.totalScore,
      exactCount: validation.exactCount,
      completedAt: args.completedAt,
    };
    await upsertDayEntry(ctx, rollup);
    await upsertMonthEntry(ctx, rollup);
    await upsertAllTimeEntry(ctx, rollup);
    await refreshGroupBoards(ctx, userId, args.mode, args.dateKey, playerKey);

    if (!runId) throw new Error("Failed to record official daily run.");
    return { ok: true, reason: null, firstFinish: true, runId };
  },
});

const rankingRowValidator = v.object({
  rank: v.number(),
  delta: v.string(),
  displayName: v.string(),
  playerKey: v.optional(v.string()),
  groupId: v.optional(v.string()),
  scoreTier: v.union(v.string(), v.null()),
  activeLabel: v.union(v.string(), v.null()),
  primaryScore: v.number(),
  secondaryMetric: v.string(),
  percentile: v.union(v.number(), v.null()),
});

export const getRankings = query({
  args: {
    scope: scopeValidator,
    period: periodValidator,
    periodKey: v.string(),
    mode: modeValidator,
    sort: sortValidator,
    playerKey: v.optional(v.string()),
    groupId: v.optional(v.id("groups")),
    limit: v.number(),
    nowDateKey: v.string(),
  },
  returns: v.object({
    live: v.boolean(),
    reason: v.union(v.string(), v.null()),
    scope: scopeValidator,
    period: periodValidator,
    periodKey: v.string(),
    mode: modeValidator,
    sort: sortValidator,
    totalRanked: v.number(),
    percentilePublished: v.boolean(),
    rows: v.array(rankingRowValidator),
    history: v.array(
      v.object({
        periodKey: v.string(),
        rank: v.union(v.number(), v.null()),
        percentile: v.union(v.number(), v.null()),
        score: v.union(v.number(), v.null()),
      }),
    ),
    viewer: v.union(
      v.object({
        playerKey: v.string(),
        displayName: v.string(),
        rank: v.union(v.number(), v.null()),
        percentile: v.union(v.number(), v.null()),
        delta: v.string(),
        primaryScore: v.union(v.number(), v.null()),
        daysPlayed: v.union(v.number(), v.null()),
        listed: v.boolean(),
        invitePrompt: v.union(v.string(), v.null()),
      }),
      v.null(),
    ),
  }),
  handler: async (ctx, args) => {
    if (!isValidPeriodKey(args.period, args.periodKey) || !isValidDateKey(args.nowDateKey)) {
      return {
        live: false,
        reason: "period_key_invalid",
        scope: args.scope,
        period: args.period,
        periodKey: args.periodKey,
        mode: args.mode,
        sort: args.sort,
        totalRanked: 0,
        percentilePublished: false,
        rows: [],
        history: [],
        viewer: null,
      };
    }
    let playerKey: string | undefined;
    try {
      playerKey = assertOptionalPlayerKey(args.playerKey);
    } catch {
      playerKey = undefined;
    }
    const limit = Math.max(1, Math.min(RANKINGS_PAGE_CAP, Math.round(args.limit)));
    const totalRanked = await getBoardTotal(ctx, {
      scope: args.scope,
      mode: args.mode,
      period: args.period,
      periodKey: args.periodKey,
      sort: args.sort,
    });
    const percentilePublished = totalRanked >= 8;
    const snapshotPeriodKey = snapshotKeyForDelta(args.period, args.periodKey, args.nowDateKey);
    const previousGroupRanks = new Map<string, number>();
    const previousPlayerRanks = new Map<string, number>();
    if (args.scope === "groups") {
      const snapshots = await ctx.db
        .query("groupRankingSnapshots")
        .withIndex("by_board", (q) =>
          q.eq("mode", args.mode).eq("period", args.period).eq("periodKey", snapshotPeriodKey),
        )
        .take(RANK_SCAN_CAP);
      for (const snapshot of snapshots) previousGroupRanks.set(snapshot.groupId, snapshot.rank);
    } else {
      const snapshots = await ctx.db
        .query("rankingSnapshots")
        .withIndex("by_board", (q) =>
          q.eq("mode", args.mode).eq("period", args.period).eq("periodKey", snapshotPeriodKey),
        )
        .take(RANK_SCAN_CAP);
      for (const snapshot of snapshots) previousPlayerRanks.set(snapshot.playerKey, snapshot.rank);
    }

    if (args.scope === "groups") {
      const page = await ctx.db
        .query("groupLeaderboardEntries")
        .withIndex("by_board_eligible", (q) =>
          q.eq("mode", args.mode).eq("period", args.period).eq("periodKey", args.periodKey).eq("eligible", true),
        )
        .order("desc")
        .take(limit);
      const rows = [];
      for (let index = 0; index < page.length; index += 1) {
        const entry = page[index]!;
        const rank = index + 1;
        rows.push({
          rank,
          delta: formatRankDelta(rank, previousGroupRanks.get(entry.groupId) ?? null).label,
          displayName: entry.groupName,
          groupId: entry.groupId,
          scoreTier: null,
          activeLabel: activeLabel(entry.activeCount, entry.memberCount),
          primaryScore: entry.primaryScore,
          secondaryMetric: `${entry.totalPoints} pts`,
          percentile: continuousRankPercentile(rank, totalRanked),
        });
      }

      let viewer = null;
      if (args.groupId) {
        const groupEntry = await ctx.db
          .query("groupLeaderboardEntries")
          .withIndex("by_group_board", (q) =>
            q.eq("groupId", args.groupId!).eq("mode", args.mode).eq("period", args.period).eq("periodKey", args.periodKey),
          )
          .unique();
        if (groupEntry) {
          const listed = groupEntry.eligible;
          let rank: number | null = null;
          if (listed) {
            const better = await ctx.db
              .query("groupLeaderboardEntries")
              .withIndex("by_board_eligible", (q) =>
                q
                  .eq("mode", args.mode)
                  .eq("period", args.period)
                  .eq("periodKey", args.periodKey)
                  .eq("eligible", true)
                  .gt("sortKey", groupEntry.sortKey),
              )
              .take(RANK_SCAN_CAP);
            rank = better.length + 1;
          }
          const previous = await ctx.db
            .query("groupRankingSnapshots")
            .withIndex("by_group_history", (q) =>
              q.eq("groupId", groupEntry.groupId).eq("mode", args.mode).eq("period", args.period).eq("periodKey", snapshotPeriodKey),
            )
            .unique();
          viewer = {
            playerKey: playerKey ?? groupEntry.groupId,
            displayName: groupEntry.groupName,
            rank,
            percentile: rank == null ? null : continuousRankPercentile(rank, totalRanked),
            delta: formatRankDelta(rank, previous?.rank ?? null).label,
            primaryScore: groupEntry.primaryScore,
            daysPlayed: groupEntry.totalRuns,
            listed,
            invitePrompt: listed ? null : "Invite a second naturalist to appear on the global group ladder.",
          };
        }
      }

      const history = args.groupId
        ? (
            await ctx.db
              .query("groupRankingSnapshots")
              .withIndex("by_group_history", (q) =>
                q.eq("groupId", args.groupId!).eq("mode", args.mode).eq("period", args.period),
              )
              .order("desc")
              .take(args.period === "month" ? 12 : 30)
          )
            .reverse()
            .map((row) => ({
              periodKey: row.periodKey,
              rank: row.rank,
              percentile: row.percentile,
              score: row.score,
            }))
        : [];

      return {
        live: true,
        reason: totalRanked === 0 ? "no_ranked_finishers" : percentilePublished ? null : "early_field",
        scope: args.scope,
        period: args.period,
        periodKey: args.periodKey,
        mode: args.mode,
        sort: args.sort,
        totalRanked,
        percentilePublished,
        rows,
        history,
        viewer,
      };
    }

    const page =
      args.sort === "avg"
        ? await ctx.db
            .query("leaderboardEntries")
            .withIndex("by_board_avg", (q) =>
              q.eq("mode", args.mode).eq("period", args.period).eq("periodKey", args.periodKey).eq("avgEligible", true),
            )
            .order("desc")
            .take(limit)
        : args.sort === "streak"
          ? await ctx.db
              .query("leaderboardEntries")
              .withIndex("by_board_streak", (q) =>
                q.eq("mode", args.mode).eq("period", args.period).eq("periodKey", args.periodKey),
              )
              .order("desc")
              .take(limit)
          : await ctx.db
              .query("leaderboardEntries")
              .withIndex("by_board_points", (q) =>
                q.eq("mode", args.mode).eq("period", args.period).eq("periodKey", args.periodKey),
              )
              .order("desc")
              .take(limit);

    const rows = [];
    for (let index = 0; index < page.length; index += 1) {
      const entry = page[index]!;
      const rank = index + 1;
      const previousRank = previousPlayerRanks.get(entry.playerKey) ?? null;
      const primaryScore =
        args.period === "day"
          ? entry.score
          : args.sort === "avg"
            ? args.period === "month"
              ? entry.avgPerDay
              : entry.careerAvg
            : args.sort === "streak"
              ? entry.bestStreak
              : entry.totalPoints;
      const secondaryMetric =
        args.period === "day"
          ? `${entry.exactCount} exact`
          : args.period === "month"
            ? `${entry.avgPerDay} avg/day · ${entry.daysPlayed} days`
            : `${entry.careerAvg} career avg · ${entry.bestStreak} best streak`;
      rows.push({
        rank,
        delta: formatRankDelta(rank, previousRank).label,
        displayName: entry.displayName,
        playerKey: entry.playerKey,
        scoreTier: null,
        activeLabel: null,
        primaryScore,
        secondaryMetric,
        percentile: continuousRankPercentile(rank, totalRanked),
      });
    }

    let viewer = null;
    let history: Array<{ periodKey: string; rank: number | null; percentile: number | null; score: number | null }> = [];
    if (playerKey) {
      const profile = await ctx.db
        .query("playerProfiles")
        .withIndex("by_playerKey", (q) => q.eq("playerKey", playerKey))
        .unique();
      const entry = await loadEntry(ctx, playerKey, args.mode, args.period, args.periodKey);
      const displayName = profile?.displayName ?? defaultPublicDisplayName(playerKey);
      if (entry) {
        const rank = await rankForIndividual(ctx, entry, args.mode, args.period, args.periodKey, args.sort);
        const previous = await previousIndividualRank(
          ctx,
          playerKey,
          args.mode,
          args.period,
          args.periodKey,
          snapshotPeriodKey,
        );
        const primaryScore =
          args.period === "day"
            ? entry.score
            : args.sort === "avg"
              ? args.period === "month"
                ? entry.avgPerDay
                : entry.careerAvg
              : args.sort === "streak"
                ? entry.bestStreak
                : entry.totalPoints;
        viewer = {
          playerKey,
          displayName,
          rank,
          percentile: rank == null ? null : continuousRankPercentile(rank, totalRanked),
          delta: formatRankDelta(rank, previous).label,
          primaryScore,
          daysPlayed: entry.daysPlayed,
          listed: rank != null,
          invitePrompt: null,
        };
      } else {
        viewer = {
          playerKey,
          displayName,
          rank: null,
          percentile: null,
          delta: "—",
          primaryScore: null,
          daysPlayed: null,
          listed: false,
          invitePrompt: null,
        };
      }
      history = (
        await ctx.db
          .query("rankingSnapshots")
          .withIndex("by_player_history", (q) =>
            q.eq("playerKey", playerKey).eq("mode", args.mode).eq("period", args.period),
          )
          .order("desc")
          .take(args.period === "month" ? 12 : 30)
      )
        .reverse()
        .map((row) => ({
          periodKey: row.periodKey,
          rank: row.rank,
          percentile: row.percentile,
          score: row.score,
        }));
    }

    return {
      live: true,
      reason: totalRanked === 0 ? "no_ranked_finishers" : percentilePublished ? null : "early_field",
      scope: args.scope,
      period: args.period,
      periodKey: args.periodKey,
      mode: args.mode,
      sort: args.sort,
      totalRanked,
      percentilePublished,
      rows,
      history,
      viewer,
    };
  },
});

export const getPlayerRankingHistory = internalQuery({
  args: {
    playerKey: v.string(),
    mode: modeValidator,
    period: periodValidator,
    paginationOpts: paginationOptsValidator,
  },
  returns: v.object({
    page: v.array(
      v.object({
        periodKey: v.string(),
        rank: v.number(),
        percentile: v.union(v.number(), v.null()),
        score: v.number(),
        totalRanked: v.number(),
      }),
    ),
    isDone: v.boolean(),
    continueCursor: v.string(),
  }),
  handler: async (ctx, args) => {
    const playerKey = assertPlayerKey(args.playerKey);
    const result = await ctx.db
      .query("rankingSnapshots")
      .withIndex("by_player_history", (q) =>
        q.eq("playerKey", playerKey).eq("mode", args.mode).eq("period", args.period),
      )
      .order("desc")
      .paginate(args.paginationOpts);
    return {
      page: result.page.map((row) => ({
        periodKey: row.periodKey,
        rank: row.rank,
        percentile: row.percentile,
        score: row.score,
        totalRanked: row.totalRanked,
      })),
      isDone: result.isDone,
      continueCursor: result.continueCursor,
    };
  },
});

export const getGroupRankingHistory = internalQuery({
  args: {
    groupId: v.id("groups"),
    mode: modeValidator,
    period: periodValidator,
    paginationOpts: paginationOptsValidator,
  },
  returns: v.object({
    page: v.array(
      v.object({
        periodKey: v.string(),
        rank: v.number(),
        percentile: v.union(v.number(), v.null()),
        score: v.number(),
        totalRanked: v.number(),
      }),
    ),
    isDone: v.boolean(),
    continueCursor: v.string(),
  }),
  handler: async (ctx, args) => {
    const result = await ctx.db
      .query("groupRankingSnapshots")
      .withIndex("by_group_history", (q) => q.eq("groupId", args.groupId).eq("mode", args.mode).eq("period", args.period))
      .order("desc")
      .paginate(args.paginationOpts);
    return {
      page: result.page.map((row) => ({
        periodKey: row.periodKey,
        rank: row.rank,
        percentile: row.percentile,
        score: row.score,
        totalRanked: row.totalRanked,
      })),
      isDone: result.isDone,
      continueCursor: result.continueCursor,
    };
  },
});

export const getDailyStanding = query({
  args: {
    dateKey: v.string(),
    mode: modeValidator,
    score: v.optional(v.number()),
  },
  returns: v.object({
    live: v.boolean(),
    avgScore: v.union(v.number(), v.null()),
    totalPlayers: v.number(),
    percentile: v.union(v.number(), v.null()),
    betterThanCopy: v.union(v.string(), v.null()),
    histogramBuckets: v.array(v.number()),
  }),
  handler: async (ctx, args) => {
    const empty = {
      live: false,
      avgScore: null,
      totalPlayers: 0,
      percentile: null,
      betterThanCopy: null,
      histogramBuckets: [] as number[],
    };
    if (!isValidDateKey(args.dateKey)) {
      return empty;
    }
    const stats = await ctx.db
      .query("dailyStats")
      .withIndex("by_date_mode", (q) => q.eq("dateKey", args.dateKey).eq("mode", args.mode))
      .unique();
    if (!stats || stats.totalPlayers <= 0) {
      return empty;
    }
    if (typeof args.score === "number" && (!Number.isFinite(args.score) || args.score < 0 || args.score > 1000)) {
      return empty;
    }
    const percentile = typeof args.score === "number" ? computePercentile(args.score, stats.histogramBuckets) : null;
    return {
      live: true,
      avgScore: stats.avgScore,
      totalPlayers: stats.totalPlayers,
      percentile,
      betterThanCopy: percentile == null ? null : `Better than ${percentile}% of naturalists today`,
      histogramBuckets: stats.histogramBuckets,
    };
  },
});

async function snapshotIndividualBoard(
  ctx: MutationCtx,
  mode: RankingMode,
  period: RankingPeriod,
  periodKey: string,
  sort: RankingSort,
  snapshotAt: string,
): Promise<void> {
  const totalRanked = await getBoardTotal(ctx, { scope: "individuals", mode, period, periodKey, sort });
  let cursor: string | null = null;
  let rank = 0;
  for (;;) {
    const pagination = { numItems: SNAPSHOT_PAGE, cursor };
    let page: PaginationResult<Doc<"leaderboardEntries">>;
    if (sort === "avg") {
      page = await ctx.db
        .query("leaderboardEntries")
        .withIndex("by_board_avg", (q) =>
          q.eq("mode", mode).eq("period", period).eq("periodKey", periodKey).eq("avgEligible", true),
        )
        .order("desc")
        .paginate(pagination);
    } else if (sort === "streak") {
      page = await ctx.db
        .query("leaderboardEntries")
        .withIndex("by_board_streak", (q) => q.eq("mode", mode).eq("period", period).eq("periodKey", periodKey))
        .order("desc")
        .paginate(pagination);
    } else {
      page = await ctx.db
        .query("leaderboardEntries")
        .withIndex("by_board_points", (q) => q.eq("mode", mode).eq("period", period).eq("periodKey", periodKey))
        .order("desc")
        .paginate(pagination);
    }
    for (const entry of page.page) {
      rank += 1;
      const existing = await ctx.db
        .query("rankingSnapshots")
        .withIndex("by_player_history", (q) =>
          q.eq("playerKey", entry.playerKey).eq("mode", mode).eq("period", period).eq("periodKey", period === "all" ? snapshotAt.slice(0, 10) : periodKey),
        )
        .unique();
      const score =
        period === "day" ? entry.score : sort === "avg" ? (period === "month" ? entry.avgPerDay : entry.careerAvg) : sort === "streak" ? entry.bestStreak : entry.totalPoints;
      const payload = {
        playerKey: entry.playerKey,
        mode,
        period,
        periodKey: period === "all" ? snapshotAt.slice(0, 10) : periodKey,
        rank,
        percentile: continuousRankPercentile(rank, totalRanked),
        score,
        totalRanked,
        snapshotAt,
      };
      if (existing) await ctx.db.patch("rankingSnapshots", existing._id, payload);
      else await ctx.db.insert("rankingSnapshots", payload);
    }
    if (page.isDone) break;
    cursor = page.continueCursor ?? null;
  }
}

async function snapshotGroupBoard(
  ctx: MutationCtx,
  mode: RankingMode,
  period: RankingPeriod,
  periodKey: string,
  snapshotAt: string,
): Promise<void> {
  const totalRanked = await getBoardTotal(ctx, {
    scope: "groups",
    mode,
    period,
    periodKey,
    sort: "points",
  });
  let cursor: string | null = null;
  let rank = 0;
  for (;;) {
    const page: PaginationResult<Doc<"groupLeaderboardEntries">> = await ctx.db
      .query("groupLeaderboardEntries")
      .withIndex("by_board_eligible", (q) =>
        q.eq("mode", mode).eq("period", period).eq("periodKey", periodKey).eq("eligible", true),
      )
      .order("desc")
      .paginate({ numItems: SNAPSHOT_PAGE, cursor });
    for (const entry of page.page) {
      rank += 1;
      const historyKey = period === "all" ? snapshotAt.slice(0, 10) : periodKey;
      const existing = await ctx.db
        .query("groupRankingSnapshots")
        .withIndex("by_group_history", (q) =>
          q.eq("groupId", entry.groupId).eq("mode", mode).eq("period", period).eq("periodKey", historyKey),
        )
        .unique();
      const payload = {
        groupId: entry.groupId,
        mode,
        period,
        periodKey: historyKey,
        rank,
        percentile: continuousRankPercentile(rank, totalRanked),
        score: entry.primaryScore,
        totalRanked,
        snapshotAt,
      };
      if (existing) await ctx.db.patch("groupRankingSnapshots", existing._id, payload);
      else await ctx.db.insert("groupRankingSnapshots", payload);
    }
    if (page.isDone) break;
    cursor = page.continueCursor ?? null;
  }
}

export const snapshotClosedDaily = internalMutation({
  args: {},
  returns: v.object({ closedDay: v.string() }),
  handler: async (ctx) => {
    const snapshotAt = new Date().toISOString();
    const today = utcDateKey(new Date());
    const closedDay = prevDateKey(today);
    const modes: RankingMode[] = ["daily", "birds"];
    for (const mode of modes) {
      await snapshotIndividualBoard(ctx, mode, "day", closedDay, "points", snapshotAt);
      await snapshotGroupBoard(ctx, mode, "day", closedDay, snapshotAt);
      await snapshotIndividualBoard(ctx, mode, "all", ALL_TIME_PERIOD_KEY, "points", snapshotAt);
      await snapshotGroupBoard(ctx, mode, "all", ALL_TIME_PERIOD_KEY, snapshotAt);
    }
    return { closedDay };
  },
});

export const snapshotClosedMonthly = internalMutation({
  args: {},
  returns: v.object({ closedMonth: v.string() }),
  handler: async (ctx) => {
    const snapshotAt = new Date().toISOString();
    const closedMonth = prevMonthKey(monthKey(utcDateKey(new Date())));
    const modes: RankingMode[] = ["daily", "birds"];
    for (const mode of modes) {
      await snapshotIndividualBoard(ctx, mode, "month", closedMonth, "points", snapshotAt);
      await snapshotGroupBoard(ctx, mode, "month", closedMonth, snapshotAt);
    }
    return { closedMonth };
  },
});
