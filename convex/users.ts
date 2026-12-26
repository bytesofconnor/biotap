import { internalMutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";
import {
  assertDateKey,
  assertDisplayName,
  assertFiniteInRange,
  assertGoogleId,
  assertIntegerInRange,
  assertIsoTimestamp,
  assertPlayerKey,
  assertSpeciesId,
  CLAIM_ATLAS_MAX,
  CLAIM_RUNS_MAX,
  DAILY_MAX_SCORE,
} from "./lib/validate";

export const getByGoogleId = internalQuery({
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
    const googleId = assertGoogleId(args.googleId);
    const user = await ctx.db
      .query("users")
      .withIndex("by_googleId", (q) => q.eq("googleId", googleId))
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

export const upsertGoogleUser = internalMutation({
  args: {
    googleId: v.string(),
    displayName: v.string(),
  },
  returns: v.id("users"),
  handler: async (ctx, args) => {
    const googleId = assertGoogleId(args.googleId);
    const displayName = assertDisplayName(args.displayName);
    const existing = await ctx.db
      .query("users")
      .withIndex("by_googleId", (q) => q.eq("googleId", googleId))
      .unique();
    if (existing) {
      await ctx.db.patch("users", existing._id, { displayName });
      return existing._id;
    }
    return await ctx.db.insert("users", {
      googleId,
      displayName,
      plan: "free",
      streak: 0,
      bestDaily: 0,
    });
  },
});

export const claimGuestProgress = internalMutation({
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
    const guestId = assertPlayerKey(args.guestId);
    const streak = assertIntegerInRange(args.streak, 0, 10_000, "streak");
    const bestDaily = assertIntegerInRange(args.bestDaily, 0, DAILY_MAX_SCORE, "bestDaily");
    if (args.runs.length > CLAIM_RUNS_MAX) throw new Error("Too many runs");
    if (args.atlas.length > CLAIM_ATLAS_MAX) throw new Error("Too many atlas entries");

    let mergedRuns = 0;
    for (const run of args.runs) {
      const dateKey = assertDateKey(run.dateKey);
      const completedAt = assertIsoTimestamp(run.completedAt, "completedAt");
      const totalScore = assertIntegerInRange(run.totalScore, 0, DAILY_MAX_SCORE, "totalScore");
      if (run.roundScores.length !== 5) throw new Error("Invalid roundScores");
      const roundScores = run.roundScores.map((score, index) => {
        const max = index >= 3 ? 300 : index === 2 ? 200 : 100;
        return assertIntegerInRange(score, 0, max, "roundScore");
      });
      const existing = await ctx.db
        .query("dailyRuns")
        .withIndex("by_user_date_mode", (q) =>
          q.eq("userId", args.userId).eq("dateKey", dateKey).eq("mode", run.mode),
        )
        .unique();
      if (!existing) {
        await ctx.db.insert("dailyRuns", {
          dateKey,
          mode: run.mode,
          totalScore,
          roundScores,
          completedAt,
          userId: args.userId,
          guestId,
        });
        mergedRuns += 1;
      } else if (totalScore > existing.totalScore) {
        await ctx.db.patch("dailyRuns", existing._id, {
          totalScore,
          roundScores,
          completedAt,
        });
        mergedRuns += 1;
      }
    }

    let mergedAtlas = 0;
    for (const entry of args.atlas) {
      const speciesId = assertSpeciesId(entry.speciesId);
      const discoveredAt = assertIsoTimestamp(entry.discoveredAt, "discoveredAt");
      const bestPct = assertFiniteInRange(entry.bestPct, 0, 100, "bestPct");
      const existing = await ctx.db
        .query("atlasEntries")
        .withIndex("by_user_species", (q) => q.eq("userId", args.userId).eq("speciesId", speciesId))
        .unique();
      if (!existing) {
        await ctx.db.insert("atlasEntries", {
          userId: args.userId,
          playerKey: guestId,
          speciesId,
          discoveredAt,
          bestPct,
          bestPercent: bestPct,
          bestPoints: 0,
          timesSeen: 1,
          lastMode: "daily",
        });
        mergedAtlas += 1;
      } else {
        await ctx.db.patch("atlasEntries", existing._id, {
          bestPct: Math.max(existing.bestPct ?? 0, bestPct),
          bestPercent: Math.max(existing.bestPercent ?? 0, bestPct),
        });
      }
    }

    await ctx.db.patch("users", args.userId, {
      streak: Math.max(user.streak, streak),
      bestDaily: Math.max(user.bestDaily, bestDaily),
    });

    return { mergedRuns, mergedAtlas };
  },
});
