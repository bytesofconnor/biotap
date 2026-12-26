import { internalMutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";
import { validateOfficialRun } from "../src/domain/rankings";
import {
  assertDateKey,
  assertIsoTimestamp,
  assertLatLng,
  assertOptionalPlayerKey,
} from "./lib/validate";
import { recordSpeciesGuesses } from "./speciesStats";

const DAILY_HISTOGRAM_BUCKETS = 21;
const DAILY_BUCKET_SIZE = 50;
const MIN_PERCENTILE_SAMPLE = 8;

function emptyHistogram(): number[] {
  return Array.from({ length: DAILY_HISTOGRAM_BUCKETS }, () => 0);
}

function bucketIndexForScore(score: number): number {
  const clamped = Math.max(0, Math.min(1000, Math.round(score)));
  return Math.min(DAILY_HISTOGRAM_BUCKETS - 1, Math.floor(clamped / DAILY_BUCKET_SIZE));
}

function computePercentile(score: number, buckets: number[]): number | null {
  const total = buckets.reduce((sum, count) => sum + count, 0);
  if (total < MIN_PERCENTILE_SAMPLE) return null;
  const index = bucketIndexForScore(score);
  let below = 0;
  for (let i = 0; i < index; i += 1) below += buckets[i] ?? 0;
  return Math.round((below / total) * 100);
}

const mode = v.union(v.literal("daily"), v.literal("birds"));

export const submitDailyRun = internalMutation({
  args: {
    userId: v.optional(v.id("users")),
    guestId: v.optional(v.string()),
    dateKey: v.string(),
    mode,
    totalScore: v.number(),
    roundScores: v.array(v.number()),
    roundGuesses: v.optional(
      v.array(
        v.object({
          lng: v.number(),
          lat: v.number(),
          distanceKm: v.number(),
          speciesId: v.optional(v.string()),
          instinctCorrect: v.optional(v.boolean()),
          points: v.optional(v.number()),
          percent: v.optional(v.number()),
        }),
      ),
    ),
    completedAt: v.string(),
    instinctScore: v.optional(v.number()),
    instinctTotal: v.optional(v.number()),
  },
  returns: v.id("dailyRuns"),
  handler: async (ctx, args) => {
    if (!args.userId && !args.guestId) {
      throw new Error("A daily run needs a userId or guestId.");
    }
    const guestId = assertOptionalPlayerKey(args.guestId);
    const dateKey = assertDateKey(args.dateKey);
    const completedAt = assertIsoTimestamp(args.completedAt, "completedAt");
    if (args.roundGuesses) {
      for (const guess of args.roundGuesses) {
        assertLatLng(guess.lat, guess.lng);
      }
    }
    const validation = validateOfficialRun({
      dateKey,
      mode: args.mode,
      totalScore: args.totalScore,
      roundScores: args.roundScores,
      roundGuesses: args.roundGuesses,
      completedAt,
      source: "official",
    });
    if (!validation.ok) {
      throw new Error(validation.reason);
    }

    const existing = args.userId
      ? await ctx.db
          .query("dailyRuns")
          .withIndex("by_user_date_mode", (q) =>
            q.eq("userId", args.userId).eq("dateKey", dateKey).eq("mode", args.mode),
          )
          .unique()
      : await ctx.db
          .query("dailyRuns")
          .withIndex("by_guest_date_mode", (q) =>
            q.eq("guestId", guestId).eq("dateKey", dateKey).eq("mode", args.mode),
          )
          .unique();

    let runId = existing?._id;
    const isFirstFinish = !existing;
    const payload = {
      userId: args.userId,
      guestId,
      dateKey,
      mode: args.mode,
      totalScore: args.totalScore,
      roundScores: args.roundScores,
      roundGuesses: args.roundGuesses,
      completedAt,
      instinctScore: args.instinctScore,
      instinctTotal: args.instinctTotal,
    };
    if (existing) {
      if (args.totalScore > existing.totalScore) {
        await ctx.db.patch("dailyRuns", existing._id, {
          totalScore: payload.totalScore,
          roundScores: payload.roundScores,
          roundGuesses: payload.roundGuesses,
          completedAt: payload.completedAt,
          instinctScore: payload.instinctScore,
          instinctTotal: payload.instinctTotal,
        });
      }
    } else {
      runId = await ctx.db.insert("dailyRuns", payload);
    }

    if (isFirstFinish) {
      if (args.roundGuesses) {
        await recordSpeciesGuesses(ctx, args.roundGuesses, args.completedAt);
      }
      const stats = await ctx.db
        .query("dailyStats")
        .withIndex("by_date_mode", (q) => q.eq("dateKey", dateKey).eq("mode", args.mode))
        .unique();
      const buckets = stats?.histogramBuckets ?? emptyHistogram();
      const index = bucketIndexForScore(args.totalScore);
      buckets[index] = (buckets[index] ?? 0) + 1;
      const totalPlayers = (stats?.totalPlayers ?? 0) + 1;
      const avgScore = Math.round(((stats?.avgScore ?? 0) * (stats?.totalPlayers ?? 0) + args.totalScore) / totalPlayers);
      if (stats) {
        await ctx.db.patch("dailyStats", stats._id, {
          histogramBuckets: buckets,
          totalPlayers,
          avgScore,
        });
      } else {
        await ctx.db.insert("dailyStats", {
          dateKey,
          mode: args.mode,
          histogramBuckets: buckets,
          totalPlayers,
          avgScore,
        });
      }
    }

    if (!runId) throw new Error("Failed to record daily run.");
    return runId;
  },
});

export const getDailyStanding = internalQuery({
  args: {
    dateKey: v.string(),
    mode,
    score: v.number(),
  },
  returns: v.object({
    live: v.boolean(),
    avgScore: v.union(v.number(), v.null()),
    totalPlayers: v.number(),
    percentile: v.union(v.number(), v.null()),
    betterThanCopy: v.union(v.string(), v.null()),
  }),
  handler: async (ctx, args) => {
    let dateKey: string;
    try {
      dateKey = assertDateKey(args.dateKey);
    } catch {
      return { live: false, avgScore: null, totalPlayers: 0, percentile: null, betterThanCopy: null };
    }
    if (!Number.isFinite(args.score) || args.score < 0 || args.score > 1000) {
      return { live: false, avgScore: null, totalPlayers: 0, percentile: null, betterThanCopy: null };
    }
    const stats = await ctx.db
      .query("dailyStats")
      .withIndex("by_date_mode", (q) => q.eq("dateKey", dateKey).eq("mode", args.mode))
      .unique();
    if (!stats || stats.totalPlayers <= 0) {
      return { live: false, avgScore: null, totalPlayers: 0, percentile: null, betterThanCopy: null };
    }
    const percentile = computePercentile(args.score, stats.histogramBuckets);
    return {
      live: true,
      avgScore: stats.avgScore,
      totalPlayers: stats.totalPlayers,
      percentile,
      betterThanCopy: percentile == null ? null : `Better than ${percentile}% of naturalists today`,
    };
  },
});
