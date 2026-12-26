import { internalMutation, query } from "./_generated/server";
import { v } from "convex/values";
import { assertDateKey, assertSpeciesId } from "./lib/validate";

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
    const date = assertDateKey(args.date);
    return await ctx.db
      .query("dailyPuzzles")
      .withIndex("by_date_mode", (q) => q.eq("date", date).eq("mode", args.mode))
      .unique();
  },
});

export const upsert = internalMutation({
  args: {
    date: v.string(),
    mode: v.union(v.literal("daily"), v.literal("birds")),
    puzzleNumber: v.number(),
    speciesIds: v.array(v.string()),
  },
  returns: v.id("dailyPuzzles"),
  handler: async (ctx, args) => {
    const date = assertDateKey(args.date);
    if (!Number.isInteger(args.puzzleNumber) || args.puzzleNumber < 1 || args.puzzleNumber > 100_000) {
      throw new Error("Invalid puzzleNumber");
    }
    if (args.speciesIds.length !== 5) throw new Error("Invalid speciesIds");
    const speciesIds = args.speciesIds.map((speciesId) => assertSpeciesId(speciesId));
    if (new Set(speciesIds).size !== 5) throw new Error("Invalid speciesIds");
    const existing = await ctx.db
      .query("dailyPuzzles")
      .withIndex("by_date_mode", (q) => q.eq("date", date).eq("mode", args.mode))
      .unique();
    if (existing) {
      await ctx.db.patch("dailyPuzzles", existing._id, {
        puzzleNumber: args.puzzleNumber,
        speciesIds,
      });
      return existing._id;
    }
    return await ctx.db.insert("dailyPuzzles", {
      date,
      mode: args.mode,
      puzzleNumber: args.puzzleNumber,
      speciesIds,
    });
  },
});
