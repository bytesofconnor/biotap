import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

const mode = v.union(
  v.literal("daily"),
  v.literal("birds"),
  v.literal("endless"),
  v.literal("archive"),
);

const PLAYER_KEY_MAX = 128;
const SPECIES_ID_MAX = 80;
const BEST_POINTS_MAX = 300;
const TIMES_SEEN_MAX = 10_000;
const PLAYER_KEY_PATTERN = /^[A-Za-z0-9._:-]+$/;
const SPECIES_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function assertPlayerKey(playerKey: string): string {
  const cleaned = playerKey.trim();
  if (
    cleaned.length < 1 ||
    cleaned.length > PLAYER_KEY_MAX ||
    !PLAYER_KEY_PATTERN.test(cleaned)
  ) {
    throw new Error("Invalid playerKey");
  }
  return cleaned;
}

function assertSpeciesId(speciesId: string): string {
  const cleaned = speciesId.trim();
  if (
    cleaned.length < 1 ||
    cleaned.length > SPECIES_ID_MAX ||
    !SPECIES_ID_PATTERN.test(cleaned)
  ) {
    throw new Error("Invalid speciesId");
  }
  return cleaned;
}

function assertDiscoveredAt(discoveredAt: string): string {
  const cleaned = discoveredAt.trim();
  if (cleaned.length < 10 || cleaned.length > 40 || Number.isNaN(Date.parse(cleaned))) {
    throw new Error("Invalid discoveredAt");
  }
  return cleaned;
}

function assertBestPercent(bestPercent: number): number {
  if (!Number.isFinite(bestPercent) || bestPercent < 0 || bestPercent > 100) {
    throw new Error("Invalid bestPercent");
  }
  return bestPercent;
}

function assertBestPoints(bestPoints: number): number {
  if (!Number.isFinite(bestPoints) || bestPoints < 0 || bestPoints > BEST_POINTS_MAX) {
    throw new Error("Invalid bestPoints");
  }
  return bestPoints;
}

function assertTimesSeen(timesSeen: number): number {
  if (!Number.isInteger(timesSeen) || timesSeen < 1 || timesSeen > TIMES_SEEN_MAX) {
    throw new Error("Invalid timesSeen");
  }
  return timesSeen;
}

function earlierIso(a: string, b: string): string {
  const aTime = Date.parse(a);
  const bTime = Date.parse(b);
  if (Number.isNaN(aTime)) return b;
  if (Number.isNaN(bTime)) return a;
  return aTime <= bTime ? a : b;
}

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
    const playerKey = assertPlayerKey(args.playerKey);
    const rows = await ctx.db
      .query("atlasEntries")
      .withIndex("by_player", (q) => q.eq("playerKey", playerKey))
      .take(200);
    return rows.map((row) => ({
      _id: row._id,
      _creationTime: row._creationTime,
      playerKey: row.playerKey ?? playerKey,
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
    const playerKey = assertPlayerKey(args.playerKey);
    const speciesId = assertSpeciesId(args.speciesId);
    const discoveredAt = assertDiscoveredAt(args.discoveredAt);
    const bestPercent = assertBestPercent(args.bestPercent);
    const bestPoints = assertBestPoints(args.bestPoints);
    const timesSeen = assertTimesSeen(args.timesSeen);
    const userId = (await getAuthUserId(ctx)) ?? undefined;

    const existingByPlayer = await ctx.db
      .query("atlasEntries")
      .withIndex("by_player_species", (q) =>
        q.eq("playerKey", playerKey).eq("speciesId", speciesId),
      )
      .unique();
    const existingByUser = userId
      ? await ctx.db
          .query("atlasEntries")
          .withIndex("by_user_species", (q) => q.eq("userId", userId).eq("speciesId", speciesId))
          .unique()
      : null;
    const existing = existingByPlayer ?? existingByUser;

    if (existing) {
      const nextPercent = Math.max(existing.bestPercent ?? existing.bestPct ?? 0, bestPercent);
      const nextPoints = Math.max(existing.bestPoints ?? 0, bestPoints);
      await ctx.db.patch("atlasEntries", existing._id, {
        bestPercent: nextPercent,
        bestPct: nextPercent,
        bestPoints: nextPoints,
        timesSeen: Math.max(existing.timesSeen ?? 0, timesSeen),
        lastMode: args.lastMode,
        discoveredAt: earlierIso(existing.discoveredAt, discoveredAt),
        userId: userId ?? existing.userId,
        playerKey: existing.playerKey ?? playerKey,
      });
      return existing._id;
    }

    return await ctx.db.insert("atlasEntries", {
      playerKey,
      userId,
      speciesId,
      discoveredAt,
      bestPercent,
      bestPct: bestPercent,
      bestPoints,
      timesSeen,
      lastMode: args.lastMode,
    });
  },
});
