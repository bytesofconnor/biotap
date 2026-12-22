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
      _id: v.id("atlasEntries"),
      _creationTime: v.number(),
      playerKey: v.string(),
      speciesId: v.string(),
      discoveredAt: v.string(),
      bestPercent: v.number(),
      bestPoints: v.number(),
      timesSeen: v.number(),
      lastMode: mode,
    }),
  ),
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("atlasEntries")
      .withIndex("by_player", (q) => q.eq("playerKey", args.playerKey))
      .take(200);
    return rows.map((row) => ({
      _id: row._id,
      _creationTime: row._creationTime,
      playerKey: row.playerKey ?? args.playerKey,
      speciesId: row.speciesId,
      discoveredAt: row.discoveredAt,
      bestPercent: row.bestPercent ?? row.bestPct ?? 0,
      bestPoints: row.bestPoints ?? 0,
      timesSeen: row.timesSeen ?? 1,
      lastMode: row.lastMode ?? "daily",
    }));
  },
});

export const upsertEntry = mutation({
  args: {
    playerKey: v.string(),
    speciesId: v.string(),
    discoveredAt: v.string(),
    bestPercent: v.number(),
    bestPoints: v.number(),
    timesSeen: v.number(),
    lastMode: mode,
  },
  returns: v.id("atlasEntries"),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("atlasEntries")
      .withIndex("by_player_species", (q) =>
        q.eq("playerKey", args.playerKey).eq("speciesId", args.speciesId),
      )
      .unique();

    if (existing) {
      await ctx.db.patch("atlasEntries", existing._id, {
        bestPercent: Math.max(existing.bestPercent ?? 0, args.bestPercent),
        bestPct: Math.max(existing.bestPct ?? 0, args.bestPercent),
        bestPoints: Math.max(existing.bestPoints ?? 0, args.bestPoints),
        timesSeen: (existing.timesSeen ?? 0) + 1,
        lastMode: args.lastMode,
      });
      return existing._id;
    }

    return await ctx.db.insert("atlasEntries", {
      ...args,
      bestPct: args.bestPercent,
    });
  },
});
