import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const getByDate = query({
  args: {
    date: v.string(),
    mode: v.union(v.literal("daily"), v.literal("birds")),
  },
  returns: v.union(
    v.object({
      _id: v.id("dailyPuzzles"),
      _creationTime: v.number(),
      date: v.string(),
      mode: v.union(v.literal("daily"), v.literal("birds")),
      puzzleNumber: v.number(),
      speciesIds: v.array(v.string()),
    }),
    v.null(),
  ),
  handler: async (ctx, args) => {
    return await ctx.db
      .query("dailyPuzzles")
      .withIndex("by_date_mode", (q) => q.eq("date", args.date).eq("mode", args.mode))
      .unique();
  },
});

export const upsert = mutation({
  args: {
    date: v.string(),
    mode: v.union(v.literal("daily"), v.literal("birds")),
    puzzleNumber: v.number(),
    speciesIds: v.array(v.string()),
  },
  returns: v.id("dailyPuzzles"),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("dailyPuzzles")
      .withIndex("by_date_mode", (q) => q.eq("date", args.date).eq("mode", args.mode))
      .unique();
    if (existing) {
      await ctx.db.patch("dailyPuzzles", existing._id, {
        puzzleNumber: args.puzzleNumber,
        speciesIds: args.speciesIds,
      });
      return existing._id;
    }
    return await ctx.db.insert("dailyPuzzles", args);
  },
});
