import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

const mode = v.union(
  v.literal("daily"),
  v.literal("birds"),
  v.literal("endless"),
  v.literal("archive"),
);

export const listByPlayer = query({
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
    return await ctx.db
      .query("runs")
      .withIndex("by_player", (q) => q.eq("playerKey", args.playerKey))
      .order("desc")
      .take(100);
  },
});

export const saveRun = mutation({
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
    const existing = await ctx.db
      .query("runs")
      .withIndex("by_player_date_mode", (q) =>
        q.eq("playerKey", args.playerKey).eq("date", args.date).eq("mode", args.mode),
      )
      .unique();

    if (existing && args.mode !== "endless") {
      await ctx.db.patch("runs", existing._id, {
        totalScore: args.totalScore,
        maxScore: args.maxScore,
        perfects: args.perfects,
        completedAt: args.completedAt,
        guessesJson: args.guessesJson,
        puzzleNumber: args.puzzleNumber,
      });
      return existing._id;
    }

    return await ctx.db.insert("runs", args);
  },
});
