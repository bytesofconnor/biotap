import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const realm = v.union(
  v.literal("Palearctic"),
  v.literal("Nearctic"),
  v.literal("Neotropical"),
  v.literal("Afrotropical"),
  v.literal("Indomalayan"),
  v.literal("Australasian"),
  v.literal("Antarctic"),
  v.literal("Oceanic"),
);

const taxon = v.union(
  v.literal("Birds"),
  v.literal("Mammals"),
  v.literal("Reptiles & Amphibians"),
  v.literal("Marine & Plants"),
);

const runMode = v.union(
  v.literal("daily"),
  v.literal("birds"),
  v.literal("endless"),
  v.literal("archive"),
);

export default defineSchema({
  species: defineTable({
    speciesId: v.string(),
    commonName: v.string(),
    binomial: v.string(),
    taxon,
    realm,
    difficulty: v.number(),
    microEndemic: v.boolean(),
  }).index("by_speciesId", ["speciesId"]),

  dailyPuzzles: defineTable({
    date: v.string(),
    mode: v.union(v.literal("daily"), v.literal("birds")),
    puzzleNumber: v.number(),
    speciesIds: v.array(v.string()),
  }).index("by_date_mode", ["date", "mode"]),

  runs: defineTable({
    playerKey: v.string(),
    date: v.string(),
    mode: runMode,
    puzzleNumber: v.number(),
    totalScore: v.number(),
    maxScore: v.number(),
    perfects: v.number(),
    completedAt: v.string(),
    guessesJson: v.string(),
  })
    .index("by_player", ["playerKey"])
    .index("by_player_date_mode", ["playerKey", "date", "mode"]),

  atlasEntries: defineTable({
    playerKey: v.optional(v.string()),
    userId: v.optional(v.id("users")),
    speciesId: v.string(),
    discoveredAt: v.string(),
    bestPercent: v.optional(v.number()),
    bestPct: v.optional(v.number()),
    bestPoints: v.optional(v.number()),
    timesSeen: v.optional(v.number()),
    lastMode: v.optional(runMode),
  })
    .index("by_player", ["playerKey"])
    .index("by_player_species", ["playerKey", "speciesId"])
    .index("by_user_species", ["userId", "speciesId"]),

  users: defineTable({
    googleId: v.string(),
    displayName: v.string(),
    plan: v.union(v.literal("free"), v.literal("plus")),
    streak: v.number(),
    bestDaily: v.number(),
  }).index("by_googleId", ["googleId"]),

  dailyRuns: defineTable({
    userId: v.optional(v.id("users")),
    guestId: v.optional(v.string()),
    dateKey: v.string(),
    mode: v.union(v.literal("daily"), v.literal("birds")),
    totalScore: v.number(),
    roundScores: v.array(v.number()),
    roundGuesses: v.optional(
      v.array(
        v.object({
          lng: v.number(),
          lat: v.number(),
          distanceKm: v.number(),
        }),
      ),
    ),
    completedAt: v.string(),
  })
    .index("by_user_date_mode", ["userId", "dateKey", "mode"])
    .index("by_guest_date_mode", ["guestId", "dateKey", "mode"])
    .index("by_date_mode", ["dateKey", "mode"]),

  groups: defineTable({
    name: v.string(),
    inviteCode: v.string(),
    ownerId: v.id("users"),
    maxMembers: v.number(),
    createdAt: v.string(),
  }).index("by_invite", ["inviteCode"]),

  groupMembers: defineTable({
    groupId: v.id("groups"),
    userId: v.id("users"),
    role: v.union(v.literal("owner"), v.literal("member")),
    joinedAt: v.string(),
  })
    .index("by_group", ["groupId"])
    .index("by_user", ["userId"])
    .index("by_group_user", ["groupId", "userId"]),

  dailyStats: defineTable({
    dateKey: v.string(),
    mode: v.union(v.literal("daily"), v.literal("birds")),
    histogramBuckets: v.array(v.number()),
    totalPlayers: v.number(),
    avgScore: v.number(),
  }).index("by_date_mode", ["dateKey", "mode"]),
});
