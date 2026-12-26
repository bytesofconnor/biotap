import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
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

export const submitDailyRun = mutation({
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
    const userId = (await getAuthUserId(ctx)) ?? undefined;
    if (!userId && !args.guestId) {
      throw new Error("A daily run needs a signed-in user or guestId.");
    }

    const existing = userId
      ? await ctx.db
          .query("dailyRuns")
          .withIndex("by_user_date_mode", (q) =>
            q.eq("userId", userId).eq("dateKey", args.dateKey).eq("mode", args.mode),
          )
          .unique()
      : await ctx.db
          .query("dailyRuns")
          .withIndex("by_guest_date_mode", (q) =>
            q.eq("guestId", args.guestId).eq("dateKey", args.dateKey).eq("mode", args.mode),
          )
          .unique();

    let runId = existing?._id;
    const isFirstFinish = !existing;
    if (existing) {
      // First finish stays locked for Daily 5 / Birds.
      runId = existing._id;
    } else {
      runId = await ctx.db.insert("dailyRuns", {
        userId,
        guestId: args.guestId,
        dateKey: args.dateKey,
        mode: args.mode,
        totalScore: args.totalScore,
        roundScores: args.roundScores,
        roundGuesses: args.roundGuesses,
        completedAt: args.completedAt,
        instinctScore: args.instinctScore,
        instinctTotal: args.instinctTotal,
        source: "official",
      });
    }

    if (isFirstFinish) {
      if (args.roundGuesses) {
        await recordSpeciesGuesses(ctx, args.roundGuesses, args.completedAt);
      }
      const stats = await ctx.db
        .query("dailyStats")
        .withIndex("by_date_mode", (q) => q.eq("dateKey", args.dateKey).eq("mode", args.mode))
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
          dateKey: args.dateKey,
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

export const getDailyStanding = query({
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
    const stats = await ctx.db
      .query("dailyStats")
      .withIndex("by_date_mode", (q) => q.eq("dateKey", args.dateKey).eq("mode", args.mode))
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
