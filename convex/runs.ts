import { internalMutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";
import {
  assertDateKey,
  assertGuessesJson,
  assertIntegerInRange,
  assertIsoTimestamp,
  assertPlayerKey,
} from "./lib/validate";

const mode = v.union(
  v.literal("daily"),
  v.literal("birds"),
  v.literal("endless"),
  v.literal("archive"),
);

export const listByPlayer = internalQuery({
  args: { playerKey: v.string() },
  returns: v.array(
    v.object({
      _id: v.id("runs"),
      _creationTime: v.number(),
      playerKey: v.string(),
      date: v.string(),
      mode,
      puzzleNumber: v.number(),
      totalScore: v.number(),
      maxScore: v.number(),
      perfects: v.number(),
      completedAt: v.string(),
      guessesJson: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const playerKey = assertPlayerKey(args.playerKey);
    return await ctx.db
      .query("runs")
      .withIndex("by_player", (q) => q.eq("playerKey", playerKey))
      .order("desc")
      .take(100);
  },
});

export const saveRun = internalMutation({
  args: {
    playerKey: v.string(),
    date: v.string(),
    mode,
    puzzleNumber: v.number(),
    totalScore: v.number(),
    maxScore: v.number(),
    perfects: v.number(),
    completedAt: v.string(),
    guessesJson: v.string(),
  },
  returns: v.id("runs"),
  handler: async (ctx, args) => {
    const playerKey = assertPlayerKey(args.playerKey);
    const date = args.mode === "endless" ? args.date.trim().slice(0, 32) : assertDateKey(args.date);
    if (!date) throw new Error("Invalid date");
    const payload = {
      playerKey,
      date,
      mode: args.mode,
      puzzleNumber: assertIntegerInRange(args.puzzleNumber, 0, 100_000, "puzzleNumber"),
      totalScore: assertIntegerInRange(args.totalScore, 0, 100_000, "totalScore"),
      maxScore: assertIntegerInRange(args.maxScore, 0, 100_000, "maxScore"),
      perfects: assertIntegerInRange(args.perfects, 0, 50, "perfects"),
      completedAt: assertIsoTimestamp(args.completedAt, "completedAt"),
      guessesJson: assertGuessesJson(args.guessesJson),
    };

    const existing = await ctx.db
      .query("runs")
      .withIndex("by_player_date_mode", (q) =>
        q.eq("playerKey", payload.playerKey).eq("date", payload.date).eq("mode", payload.mode),
      )
      .unique();

    if (existing && payload.mode !== "endless") {
      await ctx.db.patch("runs", existing._id, {
        totalScore: payload.totalScore,
        maxScore: payload.maxScore,
        perfects: payload.perfects,
        completedAt: payload.completedAt,
        guessesJson: payload.guessesJson,
        puzzleNumber: payload.puzzleNumber,
      });
      return existing._id;
    }

    return await ctx.db.insert("runs", payload);
  },
});
