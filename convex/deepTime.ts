import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internalMutation, mutation, query } from "./_generated/server";
import { assertDateKey, assertPlayerKey, assertSpeciesId } from "./lib/validate";

const packValidator = v.union(
  v.literal("dinosaurs"),
  v.literal("after"),
  v.literal("ice"),
  v.literal("recent"),
);
const revealValidator = v.union(v.literal("plates"), v.literal("ice"), v.literal("islands"));

export const getPuzzle = query({
  args: { date: v.string() },
  returns: v.union(
    v.object({
      date: v.string(),
      puzzleNumber: v.number(),
      speciesIds: v.array(v.string()),
    }),
    v.null(),
  ),
  handler: async (ctx, args) => {
    const date = assertDateKey(args.date);
    const row = await ctx.db
      .query("deepTimePuzzles")
      .withIndex("by_date", (q) => q.eq("date", date))
      .unique();
    if (!row) return null;
    return { date: row.date, puzzleNumber: row.puzzleNumber, speciesIds: row.speciesIds };
  },
});

export const listSpecies = query({
  args: {},
  returns: v.array(
    v.object({
      speciesId: v.string(),
      pack: packValidator,
      slice: v.string(),
      reveal: revealValidator,
      commonName: v.string(),
      binomial: v.string(),
    }),
  ),
  handler: async (ctx) => {
    const rows = await ctx.db.query("deepTimeSpecies").take(200);
    return rows.map((row) => ({
      speciesId: row.speciesId,
      pack: row.pack,
      slice: row.slice,
      reveal: row.reveal,
      commonName: row.commonName,
      binomial: row.binomial,
    }));
  },
});

export const upsertSpecies = internalMutation({
  args: {
    speciesId: v.string(),
    pack: packValidator,
    slice: v.string(),
    reveal: revealValidator,
    commonName: v.string(),
    binomial: v.string(),
    sitesJson: v.string(),
    sourcesJson: v.string(),
  },
  returns: v.id("deepTimeSpecies"),
  handler: async (ctx, args) => {
    const speciesId = assertSpeciesId(args.speciesId);
    if (args.sitesJson.length > 24_000) throw new Error("sitesJson too large");
    const existing = await ctx.db
      .query("deepTimeSpecies")
      .withIndex("by_speciesId", (q) => q.eq("speciesId", speciesId))
      .unique();
    const doc = { ...args, speciesId };
    if (existing) {
      await ctx.db.patch("deepTimeSpecies", existing._id, doc);
      return existing._id;
    }
    return await ctx.db.insert("deepTimeSpecies", doc);
  },
});

export const upsertPuzzle = internalMutation({
  args: {
    date: v.string(),
    puzzleNumber: v.number(),
    speciesIds: v.array(v.string()),
  },
  returns: v.id("deepTimePuzzles"),
  handler: async (ctx, args) => {
    const date = assertDateKey(args.date);
    if (args.speciesIds.length !== 5) throw new Error("Invalid speciesIds");
    const speciesIds = args.speciesIds.map((id) => assertSpeciesId(id));
    const existing = await ctx.db
      .query("deepTimePuzzles")
      .withIndex("by_date", (q) => q.eq("date", date))
      .unique();
    if (existing) return existing._id;
    return await ctx.db.insert("deepTimePuzzles", {
      date,
      puzzleNumber: args.puzzleNumber,
      speciesIds,
    });
  },
});

export const submitRun = mutation({
  args: {
    playerKey: v.string(),
    dateKey: v.string(),
    score: v.number(),
    maxScore: v.number(),
    speciesIds: v.array(v.string()),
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
    const dateKey = assertDateKey(args.dateKey);
    if (!Number.isInteger(args.score) || args.score < 0 || args.score > 1000) {
      return { ok: false, reason: "score_invalid", firstFinish: false };
    }
    if (args.maxScore !== 1000) return { ok: false, reason: "max_score_invalid", firstFinish: false };
    if (args.speciesIds.length !== 5) return { ok: false, reason: "species_invalid", firstFinish: false };
    const speciesIds = args.speciesIds.map((id) => assertSpeciesId(id));
    if (args.detailJson && args.detailJson.length > 4000) {
      return { ok: false, reason: "detail_too_large", firstFinish: false };
    }
    const existing = await ctx.db
      .query("deepTimeRuns")
      .withIndex("by_player_date", (q) => q.eq("playerKey", playerKey).eq("dateKey", dateKey))
      .unique();
    if (existing) return { ok: true, reason: "first_finish_locked", firstFinish: false };
    const userId = (await getAuthUserId(ctx)) ?? undefined;
    await ctx.db.insert("deepTimeRuns", {
      playerKey,
      userId,
      dateKey,
      score: args.score,
      maxScore: args.maxScore,
      speciesIds,
      detailJson: args.detailJson,
      completedAt: args.completedAt,
    });
    return { ok: true, reason: null, firstFinish: true };
  },
});

export const listRunsByPlayer = query({
  args: { playerKey: v.string() },
  returns: v.array(
    v.object({
      dateKey: v.string(),
      score: v.number(),
      maxScore: v.number(),
      completedAt: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const playerKey = assertPlayerKey(args.playerKey);
    const rows = await ctx.db
      .query("deepTimeRuns")
      .withIndex("by_player", (q) => q.eq("playerKey", playerKey))
      .take(60);
    return rows.map((row) => ({
      dateKey: row.dateKey,
      score: row.score,
      maxScore: row.maxScore,
      completedAt: row.completedAt,
    }));
  },
});
