import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import {
  isOfficialRankedRun,
  maxNumber,
  mergeAtlasBestPct,
  shouldKeepExistingOfficialRun,
} from "../src/domain/guestMerge";
import { sanitizePublicDisplayName } from "../src/domain/rankings";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import {
  assertDateKey,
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

const dailyMode = v.union(v.literal("daily"), v.literal("birds"));
const modeRunMode = v.union(v.literal("cousins"), v.literal("connections"), v.literal("transect"));

function publicDisplayName(user: Doc<"users"> | null, fallbackKey: string): string {
  return sanitizePublicDisplayName(user?.displayName ?? user?.name, fallbackKey);
}

function assertGuestKey(value: string): string {
  return assertPlayerKey(value);
}

async function requireUserId(ctx: QueryCtx | MutationCtx): Promise<Id<"users">> {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new Error("Sign in to continue.");
  return userId;
}

async function findUserDailyRun(
  ctx: MutationCtx,
  userId: Id<"users">,
  dateKey: string,
  mode: "daily" | "birds",
) {
  return await ctx.db
    .query("dailyRuns")
    .withIndex("by_user_date_mode", (q) => q.eq("userId", userId).eq("dateKey", dateKey).eq("mode", mode))
    .unique();
}

async function findGuestDailyRuns(ctx: MutationCtx, guestId: string, playerKey: string) {
  const byGuest = await ctx.db
    .query("dailyRuns")
    .withIndex("by_guest_date_mode", (q) => q.eq("guestId", guestId))
    .take(200);
  const byPlayer = await ctx.db
    .query("dailyRuns")
    .withIndex("by_player_date_mode", (q) => q.eq("playerKey", playerKey))
    .take(200);
  const seen = new Set<string>();
  const rows: Doc<"dailyRuns">[] = [];
  for (const row of [...byGuest, ...byPlayer]) {
    if (seen.has(row._id)) continue;
    seen.add(row._id);
    rows.push(row);
  }
  return rows;
}

export const currentUser = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      displayName: v.string(),
      streak: v.number(),
      bestDaily: v.number(),
      plan: v.union(v.literal("free"), v.literal("plus")),
      synced: v.boolean(),
    }),
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const user = await ctx.db.get("users", userId);
    if (!user) return null;
    return {
      displayName: publicDisplayName(user, userId),
      streak: user.streak ?? 0,
      bestDaily: user.bestDaily ?? 0,
      plan: user.plan ?? "free",
      synced: true,
    };
  },
});

export const guestClaimStatus = query({
  args: { guestId: v.string() },
  returns: v.object({
    signedIn: v.boolean(),
    claimed: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return { signedIn: false, claimed: false };
    let guestId: string;
    try {
      guestId = assertPlayerKey(args.guestId);
    } catch {
      return { signedIn: true, claimed: false };
    }
    const claimed = await ctx.db
      .query("claimedGuestKeys")
      .withIndex("by_user_guest", (q) => q.eq("userId", userId).eq("guestId", guestId))
      .unique();
    return { signedIn: true, claimed: Boolean(claimed) };
  },
});

export const cloudSnapshot = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      displayName: v.string(),
      streak: v.number(),
      bestDaily: v.number(),
      atlas: v.array(
        v.object({
          speciesId: v.string(),
          discoveredAt: v.string(),
          bestPercent: v.number(),
          bestPoints: v.number(),
          timesSeen: v.number(),
          lastMode: v.union(
            v.literal("daily"),
            v.literal("birds"),
            v.literal("endless"),
            v.literal("archive"),
          ),
        }),
      ),
      runs: v.array(
        v.object({
          dateKey: v.string(),
          mode: dailyMode,
          totalScore: v.number(),
          roundScores: v.array(v.number()),
          roundGuesses: v.optional(
            v.array(
              v.object({
                lng: v.number(),
                lat: v.number(),
                distanceKm: v.number(),
                speciesId: v.optional(v.string()),
                instinctCorrect: v.optional(v.boolean()),
                points: v.optional(v.number()),
                percent: v.optional(v.number()),
              }),
            ),
          ),
          completedAt: v.string(),
          source: v.union(v.literal("official"), v.literal("archive")),
        }),
      ),
      modeRuns: v.array(
        v.object({
          mode: modeRunMode,
          dateKey: v.string(),
          score: v.number(),
          maxScore: v.number(),
          perfectCount: v.number(),
          mistakes: v.number(),
          completedAt: v.string(),
        }),
      ),
    }),
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const user = await ctx.db.get("users", userId);
    if (!user) return null;

    const atlasRows = await ctx.db
      .query("atlasEntries")
      .withIndex("by_user_species", (q) => q.eq("userId", userId))
      .take(200);
    const dailyRows = await ctx.db
      .query("dailyRuns")
      .withIndex("by_user_date_mode", (q) => q.eq("userId", userId))
      .take(200);
    const modeRows = await ctx.db
      .query("modeRuns")
      .withIndex("by_user_mode_date", (q) => q.eq("userId", userId))
      .take(200);

    return {
      displayName: publicDisplayName(user, userId),
      streak: user.streak ?? 0,
      bestDaily: user.bestDaily ?? 0,
      atlas: atlasRows.map((row) => ({
        speciesId: row.speciesId,
        discoveredAt: row.discoveredAt,
        bestPercent: row.bestPercent ?? row.bestPct ?? 0,
        bestPoints: row.bestPoints ?? 0,
        timesSeen: row.timesSeen ?? 1,
        lastMode: row.lastMode ?? "daily",
      })),
      runs: dailyRows.map((row) => ({
        dateKey: row.dateKey,
        mode: row.mode,
        totalScore: row.totalScore,
        roundScores: row.roundScores,
        roundGuesses: row.roundGuesses,
        completedAt: row.completedAt,
        source: row.source ?? "official",
      })),
      modeRuns: modeRows.map((row) => ({
        mode: row.mode,
        dateKey: row.dateKey,
        score: row.score,
        maxScore: row.maxScore,
        perfectCount: row.perfectCount,
        mistakes: row.mistakes,
        completedAt: row.completedAt,
      })),
    };
  },
});

export const accountDossier = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      displayName: v.string(),
      bio: v.string(),
      homeRealm: v.string(),
      favoriteTaxon: v.string(),
      avatarEmblem: v.string(),
      avatarColor: v.string(),
      avatarMode: v.string(),
      signatureSpeciesId: v.string(),
    }),
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const user = await ctx.db.get("users", userId);
    if (!user) return null;
    const profiles = await ctx.db
      .query("playerProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .take(1);
    const profile = profiles[0];
    return {
      displayName: profile?.displayName || publicDisplayName(user, userId),
      bio: profile?.bio ?? "",
      homeRealm: profile?.homeRealm ?? "",
      favoriteTaxon: profile?.favoriteTaxon ?? "",
      avatarEmblem: profile?.avatarEmblem ?? "compass",
      avatarColor: profile?.avatarColor ?? "brass",
      avatarMode: profile?.avatarMode ?? "species",
      signatureSpeciesId: profile?.signatureSpeciesId ?? "snow-leopard",
    };
  },
});

export const getByGoogleId = query({
  args: { googleId: v.string() },
  returns: v.union(
    v.null(),
    v.object({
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
      displayName: publicDisplayName(user, args.googleId),
      plan: user.plan ?? "free",
      streak: user.streak ?? 0,
      bestDaily: user.bestDaily ?? 0,
    };
  },
});

export const upsertGoogleUser = mutation({
  args: {
    googleId: v.optional(v.string()),
    displayName: v.optional(v.string()),
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    return userId;
  },
});

export const updateAccountDisplayName = mutation({
  args: { displayName: v.string() },
  returns: v.string(),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const user = await ctx.db.get("users", userId);
    if (!user) throw new Error("Unknown user");
    const displayName = sanitizePublicDisplayName(args.displayName.trim(), user.googleId ?? userId);
    await ctx.db.patch("users", userId, { displayName });
    const profiles = await ctx.db
      .query("playerProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .take(20);
    const nowIso = new Date().toISOString();
    for (const profile of profiles) {
      await ctx.db.patch("playerProfiles", profile._id, { displayName, updatedAt: nowIso });
    }
    return displayName;
  },
});

export const claimGuestProgress = mutation({
  args: {
    guestId: v.string(),
    playerKey: v.optional(v.string()),
    streak: v.number(),
    bestDaily: v.number(),
    runs: v.array(
      v.object({
        dateKey: v.string(),
        mode: dailyMode,
        totalScore: v.number(),
        roundScores: v.array(v.number()),
        completedAt: v.string(),
        source: v.optional(v.union(v.literal("official"), v.literal("archive"))),
      }),
    ),
    atlas: v.array(
      v.object({
        speciesId: v.string(),
        bestPct: v.number(),
        discoveredAt: v.string(),
      }),
    ),
    modeRuns: v.optional(
      v.array(
        v.object({
          mode: modeRunMode,
          dateKey: v.string(),
          score: v.number(),
          maxScore: v.number(),
          perfectCount: v.number(),
          mistakes: v.number(),
          completedAt: v.string(),
        }),
      ),
    ),
  },
  returns: v.object({
    mergedRuns: v.number(),
    mergedAtlas: v.number(),
    alreadyClaimed: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const user = await ctx.db.get("users", userId);
    if (!user) throw new Error("Unknown user");

    const guestId = assertGuestKey(args.guestId);
    const playerKey = assertGuestKey(args.playerKey?.trim() || guestId);
    const streak = assertIntegerInRange(args.streak, 0, 10_000, "streak");
    const bestDaily = assertIntegerInRange(args.bestDaily, 0, DAILY_MAX_SCORE, "bestDaily");
    if (args.runs.length > CLAIM_RUNS_MAX) throw new Error("Too many runs");
    if (args.atlas.length > CLAIM_ATLAS_MAX) throw new Error("Too many atlas entries");

    const existingClaim = await ctx.db
      .query("claimedGuestKeys")
      .withIndex("by_guestId", (q) => q.eq("guestId", guestId))
      .unique();
    const existingPlayerClaim =
      playerKey === guestId
        ? null
        : await ctx.db
            .query("claimedGuestKeys")
            .withIndex("by_guestId", (q) => q.eq("guestId", playerKey))
            .unique();
    const priorClaim = existingClaim ?? existingPlayerClaim;
    if (priorClaim) {
      return {
        mergedRuns: priorClaim.userId === userId ? priorClaim.mergedRuns : 0,
        mergedAtlas: priorClaim.userId === userId ? priorClaim.mergedAtlas : 0,
        alreadyClaimed: true,
      };
    }

    let mergedRuns = 0;
    const guestRuns = await findGuestDailyRuns(ctx, guestId, playerKey);
    for (const guestRun of guestRuns) {
      const existing = await findUserDailyRun(ctx, userId, guestRun.dateKey, guestRun.mode);
      if (shouldKeepExistingOfficialRun(existing)) {
        if (!guestRun.userId) {
          await ctx.db.patch("dailyRuns", guestRun._id, { userId });
        }
        continue;
      }
      if (!existing) {
        if (guestRun.userId && guestRun.userId !== userId) continue;
        await ctx.db.patch("dailyRuns", guestRun._id, { userId, guestId, playerKey });
        mergedRuns += 1;
      } else if (!isOfficialRankedRun(existing) && isOfficialRankedRun(guestRun)) {
        await ctx.db.patch("dailyRuns", existing._id, {
          totalScore: guestRun.totalScore,
          roundScores: guestRun.roundScores,
          completedAt: guestRun.completedAt,
          source: guestRun.source ?? "official",
          guestId,
          playerKey,
        });
        mergedRuns += 1;
      }
    }

    for (const run of args.runs) {
      const dateKey = assertDateKey(run.dateKey);
      const completedAt = assertIsoTimestamp(run.completedAt, "completedAt");
      const totalScore = assertIntegerInRange(run.totalScore, 0, DAILY_MAX_SCORE, "totalScore");
      if (run.roundScores.length !== 5) throw new Error("Invalid roundScores");
      const roundScores = run.roundScores.map((score, index) => {
        const max = index >= 3 ? 300 : index === 2 ? 200 : 100;
        return assertIntegerInRange(score, 0, max, "roundScore");
      });
      const existing = await findUserDailyRun(ctx, userId, dateKey, run.mode);
      if (existing) continue;
      const source = run.source === "official" ? "archive" : (run.source ?? "archive");
      await ctx.db.insert("dailyRuns", {
        userId,
        guestId,
        playerKey,
        dateKey,
        mode: run.mode,
        totalScore,
        roundScores,
        completedAt,
        source,
        serverVerified: false,
      });
      mergedRuns += 1;
    }

    let mergedAtlas = 0;
    const guestAtlas = [
      ...(await ctx.db
        .query("atlasEntries")
        .withIndex("by_player", (q) => q.eq("playerKey", guestId))
        .take(200)),
      ...(playerKey === guestId
        ? []
        : await ctx.db
            .query("atlasEntries")
            .withIndex("by_player", (q) => q.eq("playerKey", playerKey))
            .take(200)),
    ];
    const incomingAtlas = [
      ...guestAtlas.map((entry) => ({
        speciesId: entry.speciesId,
        bestPct: entry.bestPct ?? entry.bestPercent ?? 0,
        discoveredAt: entry.discoveredAt,
        bestPoints: entry.bestPoints ?? 0,
        timesSeen: entry.timesSeen ?? 1,
        lastMode: entry.lastMode ?? "daily",
        existingId: entry._id,
      })),
      ...args.atlas.map((entry) => ({
          speciesId: assertSpeciesId(entry.speciesId),
          bestPct: assertFiniteInRange(entry.bestPct, 0, 100, "bestPct"),
          discoveredAt: assertIsoTimestamp(entry.discoveredAt, "discoveredAt"),
          bestPoints: 0,
          timesSeen: 1,
          lastMode: "daily" as const,
          existingId: undefined,
        })),
    ];

    const seenSpecies = new Set<string>();
    for (const entry of incomingAtlas) {
      const existing = await ctx.db
        .query("atlasEntries")
        .withIndex("by_user_species", (q) => q.eq("userId", userId).eq("speciesId", entry.speciesId))
        .unique();
      if (!existing) {
        if (entry.existingId) {
          await ctx.db.patch("atlasEntries", entry.existingId, { userId, playerKey });
        } else if (!seenSpecies.has(entry.speciesId)) {
          await ctx.db.insert("atlasEntries", {
            userId,
            playerKey,
            speciesId: entry.speciesId,
            discoveredAt: entry.discoveredAt,
            bestPct: entry.bestPct,
            bestPercent: entry.bestPct,
            bestPoints: entry.bestPoints,
            timesSeen: entry.timesSeen,
            lastMode: entry.lastMode,
          });
        }
        if (!seenSpecies.has(entry.speciesId)) mergedAtlas += 1;
      } else {
        await ctx.db.patch("atlasEntries", existing._id, {
          bestPct: mergeAtlasBestPct(existing.bestPct ?? existing.bestPercent, entry.bestPct),
          bestPercent: mergeAtlasBestPct(existing.bestPercent ?? existing.bestPct, entry.bestPct),
          bestPoints: Math.max(existing.bestPoints ?? 0, entry.bestPoints),
          timesSeen: Math.max(existing.timesSeen ?? 1, entry.timesSeen),
        });
      }
      seenSpecies.add(entry.speciesId);
    }

    const guestModeRuns = await ctx.db
      .query("modeRuns")
      .withIndex("by_player_mode", (q) => q.eq("playerKey", playerKey))
      .take(200);
    for (const row of guestModeRuns) {
      const existing = await ctx.db
        .query("modeRuns")
        .withIndex("by_user_mode_date", (q) =>
          q.eq("userId", userId).eq("mode", row.mode).eq("dateKey", row.dateKey),
        )
        .unique();
      if (existing) continue;
      await ctx.db.patch("modeRuns", row._id, { userId });
    }
    for (const run of args.modeRuns ?? []) {
      const existingUser = await ctx.db
        .query("modeRuns")
        .withIndex("by_user_mode_date", (q) =>
          q.eq("userId", userId).eq("mode", run.mode).eq("dateKey", run.dateKey),
        )
        .unique();
      if (existingUser) continue;
      const existingPlayer = await ctx.db
        .query("modeRuns")
        .withIndex("by_player_mode_date", (q) =>
          q.eq("playerKey", playerKey).eq("mode", run.mode).eq("dateKey", run.dateKey),
        )
        .unique();
      if (existingPlayer) {
        if (!existingPlayer.userId) await ctx.db.patch("modeRuns", existingPlayer._id, { userId });
        continue;
      }
      await ctx.db.insert("modeRuns", {
        mode: run.mode,
        playerKey,
        userId,
        dateKey: run.dateKey,
        score: run.score,
        maxScore: run.maxScore,
        perfectCount: run.perfectCount,
        mistakes: run.mistakes,
        completedAt: run.completedAt,
      });
    }

    const profiles = [
      await ctx.db
        .query("playerProfiles")
        .withIndex("by_playerKey", (q) => q.eq("playerKey", playerKey))
        .unique(),
      guestId === playerKey
        ? null
        : await ctx.db
            .query("playerProfiles")
            .withIndex("by_playerKey", (q) => q.eq("playerKey", guestId))
            .unique(),
    ];
    const nowIso = new Date().toISOString();
    for (const profile of profiles) {
      if (!profile) continue;
      await ctx.db.patch("playerProfiles", profile._id, {
        userId,
        displayName: publicDisplayName(user, playerKey),
        updatedAt: nowIso,
      });
    }

    const membershipKeys = playerKey === guestId ? [playerKey] : [playerKey, guestId];
    const memberships = (
      await Promise.all(
        membershipKeys.map((key) =>
          ctx.db
            .query("groupMembers")
            .withIndex("by_playerKey", (q) => q.eq("playerKey", key))
            .take(40),
        ),
      )
    ).flat();
    const seenMemberships = new Set<string>();
    for (const membership of memberships) {
      if (seenMemberships.has(membership._id)) continue;
      seenMemberships.add(membership._id);
      if (!membership.userId) {
        await ctx.db.patch("groupMembers", membership._id, { userId });
      }
      const group = await ctx.db.get("groups", membership.groupId);
      if (
        group &&
        (group.ownerPlayerKey === playerKey || group.ownerPlayerKey === guestId) &&
        !group.ownerId
      ) {
        await ctx.db.patch("groups", group._id, { ownerId: userId });
      }
    }

    await ctx.db.patch("users", userId, {
      streak: maxNumber(user.streak, streak),
      bestDaily: maxNumber(user.bestDaily, bestDaily),
    });

    await ctx.db.insert("claimedGuestKeys", {
      userId,
      guestId,
      playerKey,
      claimedAt: nowIso,
      mergedRuns,
      mergedAtlas,
    });

    return { mergedRuns, mergedAtlas, alreadyClaimed: false };
  },
});
