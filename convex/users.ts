import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const getByGoogleId = query({
  args: { googleId: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id("users"),
      googleId: v.string(),
      displayName: v.string(),
      plan: v.union(v.literal("free"), v.literal("plus")),
      streak: v.number(),
      bestDaily: v.number(),
    }),
  ),
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_googleId", (q) => q.eq("googleId", args.googleId))
      .unique();
    if (!user) return null;
    return {
      _id: user._id,
      googleId: user.googleId,
      displayName: user.displayName,
      plan: user.plan,
      streak: user.streak,
      bestDaily: user.bestDaily,
    };
  },
});

export const upsertGoogleUser = mutation({
  args: {
    googleId: v.string(),
    displayName: v.string(),
  },
  returns: v.id("users"),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("users")
      .withIndex("by_googleId", (q) => q.eq("googleId", args.googleId))
      .unique();
    if (existing) {
      await ctx.db.patch("users", existing._id, { displayName: args.displayName });
      return existing._id;
    }
    return await ctx.db.insert("users", {
      googleId: args.googleId,
      displayName: args.displayName,
      plan: "free",
      streak: 0,
      bestDaily: 0,
    });
  },
});

export const claimGuestProgress = mutation({
  args: {
    userId: v.id("users"),
    guestId: v.string(),
    streak: v.number(),
    bestDaily: v.number(),
    runs: v.array(
      v.object({
        dateKey: v.string(),
        mode: v.union(v.literal("daily"), v.literal("birds")),
        totalScore: v.number(),
        roundScores: v.array(v.number()),
        completedAt: v.string(),
      }),
    ),
    atlas: v.array(
      v.object({
        speciesId: v.string(),
        bestPct: v.number(),
        discoveredAt: v.string(),
      }),
    ),
  },
  returns: v.object({ mergedRuns: v.number(), mergedAtlas: v.number() }),
  handler: async (ctx, args) => {
    const user = await ctx.db.get("users", args.userId);
    if (!user) throw new Error("Unknown user");

    let mergedRuns = 0;
    for (const run of args.runs) {
      const existing = await ctx.db
        .query("dailyRuns")
        .withIndex("by_user_date_mode", (q) =>
          q.eq("userId", args.userId).eq("dateKey", run.dateKey).eq("mode", run.mode),
        )
        .unique();
      if (!existing) {
        await ctx.db.insert("dailyRuns", { ...run, userId: args.userId, guestId: args.guestId });
        mergedRuns += 1;
      } else if (run.totalScore > existing.totalScore) {
        await ctx.db.patch("dailyRuns", existing._id, {
          totalScore: run.totalScore,
          roundScores: run.roundScores,
          completedAt: run.completedAt,
        });
        mergedRuns += 1;
      }
    }

    let mergedAtlas = 0;
    for (const entry of args.atlas) {
      const existing = await ctx.db
        .query("atlasEntries")
        .withIndex("by_user_species", (q) => q.eq("userId", args.userId).eq("speciesId", entry.speciesId))
        .unique();
      if (!existing) {
        await ctx.db.insert("atlasEntries", {
          userId: args.userId,
          playerKey: args.guestId,
          speciesId: entry.speciesId,
          discoveredAt: entry.discoveredAt,
          bestPct: entry.bestPct,
          bestPercent: entry.bestPct,
          bestPoints: 0,
          timesSeen: 1,
          lastMode: "daily",
        });
        mergedAtlas += 1;
      } else {
        await ctx.db.patch("atlasEntries", existing._id, {
          bestPct: Math.max(existing.bestPct ?? 0, entry.bestPct),
          bestPercent: Math.max(existing.bestPercent ?? 0, entry.bestPct),
        });
      }
    }

    await ctx.db.patch("users", args.userId, {
      streak: Math.max(user.streak, args.streak),
      bestDaily: Math.max(user.bestDaily, args.bestDaily),
    });

    return { mergedRuns, mergedAtlas };
  },
});
