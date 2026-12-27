import { v } from "convex/values";
import {
  MODE_DETAIL_JSON_MAX,
  MODE_PLAYER_HISTORY_CAP,
  computeModePercentile,
  emptyScoreBuckets,
  formatModePercentileCopy,
  recordModeScore,
  validateModeRun,
  type ModeRunMode,
} from "../src/domain/modeRuns";
import { isValidDateKey } from "../src/domain/rankings";
import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";

const modeValidator = v.union(v.literal("cousins"), v.literal("connections"), v.literal("transect"));

const PLAYER_KEY_MAX = 128;
const PLAYER_KEY_PATTERN = /^[A-Za-z0-9._:-]+$/;

function assertPlayerKey(playerKey: string): string | null {
  const cleaned = playerKey.trim();
  if (cleaned.length < 1 || cleaned.length > PLAYER_KEY_MAX || !PLAYER_KEY_PATTERN.test(cleaned)) {
    return null;
  }
  return cleaned;
}

export const submitModeRun = mutation({
  args: {
    mode: modeValidator,
    playerKey: v.string(),
    dateKey: v.string(),
    score: v.number(),
    maxScore: v.number(),
    perfectCount: v.number(),
    mistakes: v.number(),
    detailJson: v.optional(v.string()),
    completedAt: v.string(),
  },
  returns: v.object({
    ok: v.boolean(),
    reason: v.union(v.string(), v.null()),
    firstFinish: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const playerKey = assertPlayerKey(args.playerKey);
    if (!playerKey) return { ok: false, reason: "player_key_required", firstFinish: false };
    const validation = validateModeRun({ ...args, playerKey });
    if (!validation.ok) return { ok: false, reason: validation.reason, firstFinish: false };

    const existing = await ctx.db
      .query("modeRuns")
      .withIndex("by_player_mode_date", (q) =>
        q.eq("playerKey", playerKey).eq("mode", args.mode).eq("dateKey", args.dateKey),
      )
      .unique();
    if (existing) {
      return { ok: true, reason: "first_finish_locked", firstFinish: false };
    }

    const detailJson =
      args.detailJson && args.detailJson.length <= MODE_DETAIL_JSON_MAX ? args.detailJson : undefined;
    const userId = (await getAuthUserId(ctx)) ?? undefined;
    await ctx.db.insert("modeRuns", {
      mode: args.mode,
      playerKey,
      userId,
      dateKey: args.dateKey,
      score: args.score,
      maxScore: args.maxScore,
      perfectCount: args.perfectCount,
      mistakes: args.mistakes,
      detailJson,
      completedAt: args.completedAt,
    });

    const stats = await ctx.db
      .query("modeDailyStats")
      .withIndex("by_mode_date", (q) => q.eq("mode", args.mode).eq("dateKey", args.dateKey))
      .unique();
    const scoreBuckets = recordModeScore(stats?.scoreBuckets ?? emptyScoreBuckets(args.maxScore), args.score, args.maxScore);
    const totalPlayers = (stats?.totalPlayers ?? 0) + 1;
    const totalScore = (stats?.totalScore ?? 0) + args.score;
    const perfectPlayers = (stats?.perfectPlayers ?? 0) + (args.score >= args.maxScore ? 1 : 0);
    if (stats) {
      await ctx.db.patch("modeDailyStats", stats._id, {
        totalPlayers,
        totalScore,
        perfectPlayers,
        scoreBuckets,
      });
    } else {
      await ctx.db.insert("modeDailyStats", {
        mode: args.mode,
        dateKey: args.dateKey,
        totalPlayers,
        totalScore,
        perfectPlayers,
        scoreBuckets,
      });
    }

    return { ok: true, reason: null, firstFinish: true };
  },
});

export const getModeDailyStanding = query({
  args: {
    mode: modeValidator,
    dateKey: v.string(),
    score: v.optional(v.number()),
  },
  returns: v.object({
    live: v.boolean(),
    totalPlayers: v.number(),
    avgScore: v.union(v.number(), v.null()),
    perfectPlayers: v.number(),
    percentile: v.union(v.number(), v.null()),
    betterThanCopy: v.union(v.string(), v.null()),
  }),
  handler: async (ctx, args) => {
    if (!isValidDateKey(args.dateKey)) {
      return {
        live: false,
        totalPlayers: 0,
        avgScore: null,
        perfectPlayers: 0,
        percentile: null,
        betterThanCopy: null,
      };
    }
    const stats = await ctx.db
      .query("modeDailyStats")
      .withIndex("by_mode_date", (q) => q.eq("mode", args.mode).eq("dateKey", args.dateKey))
      .unique();
    if (!stats || stats.totalPlayers <= 0) {
      return {
        live: false,
        totalPlayers: 0,
        avgScore: null,
        perfectPlayers: 0,
        percentile: null,
        betterThanCopy: null,
      };
    }
    const percentile = typeof args.score === "number" ? computeModePercentile(args.score, stats.scoreBuckets) : null;
    return {
      live: true,
      totalPlayers: stats.totalPlayers,
      avgScore: Math.round((stats.totalScore / stats.totalPlayers) * 10) / 10,
      perfectPlayers: stats.perfectPlayers,
      percentile,
      betterThanCopy: formatModePercentileCopy(percentile),
    };
  },
});

export const listModeRunsByPlayer = query({
  args: {
    playerKey: v.string(),
    mode: v.optional(modeValidator),
  },
  returns: v.array(
    v.object({
      mode: modeValidator,
      dateKey: v.string(),
      score: v.number(),
      maxScore: v.number(),
      perfectCount: v.number(),
      mistakes: v.number(),
      completedAt: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const playerKey = assertPlayerKey(args.playerKey);
    if (!playerKey) return [];
    const rows = args.mode
      ? await ctx.db
          .query("modeRuns")
          .withIndex("by_player_mode", (q) => q.eq("playerKey", playerKey).eq("mode", args.mode as ModeRunMode))
          .order("desc")
          .take(MODE_PLAYER_HISTORY_CAP)
      : await ctx.db
          .query("modeRuns")
          .withIndex("by_player_mode", (q) => q.eq("playerKey", playerKey))
          .order("desc")
          .take(MODE_PLAYER_HISTORY_CAP);
    return rows.map((row) => ({
      mode: row.mode,
      dateKey: row.dateKey,
      score: row.score,
      maxScore: row.maxScore,
      perfectCount: row.perfectCount,
      mistakes: row.mistakes,
      completedAt: row.completedAt,
    }));
  },
});
