import { authTables } from "@convex-dev/auth/server";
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
  ...authTables,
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
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    googleId: v.optional(v.string()),
    displayName: v.optional(v.string()),
    plan: v.optional(v.union(v.literal("free"), v.literal("plus"))),
    streak: v.optional(v.number()),
    bestDaily: v.optional(v.number()),
  })
    .index("email", ["email"])
    .index("phone", ["phone"])
    .index("by_googleId", ["googleId"]),

  dailyRuns: defineTable({
    userId: v.optional(v.id("users")),
    guestId: v.optional(v.string()),
    playerKey: v.optional(v.string()),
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
          speciesId: v.optional(v.string()),
          instinctCorrect: v.optional(v.boolean()),
          points: v.optional(v.number()),
          percent: v.optional(v.number()),
        }),
      ),
    ),
    completedAt: v.string(),
    source: v.optional(v.union(v.literal("official"), v.literal("archive"))),
    serverVerified: v.optional(v.boolean()),
    exactCount: v.optional(v.number()),
    instinctScore: v.optional(v.number()),
    instinctTotal: v.optional(v.number()),
  })
    .index("by_user_date_mode", ["userId", "dateKey", "mode"])
    .index("by_guest_date_mode", ["guestId", "dateKey", "mode"])
    .index("by_player_date_mode", ["playerKey", "dateKey", "mode"])
    .index("by_date_mode", ["dateKey", "mode"]),

  groups: defineTable({
    name: v.string(),
    inviteCode: v.string(),
    ownerId: v.optional(v.id("users")),
    ownerPlayerKey: v.optional(v.string()),
    description: v.optional(v.string()),
    emblem: v.optional(v.string()),
    archivedAt: v.optional(v.string()),
    updatedAt: v.optional(v.string()),
    maxMembers: v.number(),
    createdAt: v.string(),
  })
    .index("by_invite", ["inviteCode"])
    .index("by_ownerPlayerKey", ["ownerPlayerKey"]),

  groupMembers: defineTable({
    groupId: v.id("groups"),
    userId: v.optional(v.id("users")),
    playerKey: v.optional(v.string()),
    displayName: v.optional(v.string()),
    avatarEmblem: v.optional(v.string()),
    avatarColor: v.optional(v.string()),
    role: v.union(v.literal("owner"), v.literal("member")),
    joinedAt: v.string(),
  })
    .index("by_group", ["groupId"])
    .index("by_user", ["userId"])
    .index("by_group_user", ["groupId", "userId"])
    .index("by_playerKey", ["playerKey"])
    .index("by_group_playerKey", ["groupId", "playerKey"]),

  dailyStats: defineTable({
    dateKey: v.string(),
    mode: v.union(v.literal("daily"), v.literal("birds")),
    histogramBuckets: v.array(v.number()),
    totalPlayers: v.number(),
    avgScore: v.number(),
  }).index("by_date_mode", ["dateKey", "mode"]),

  playerProfiles: defineTable({
    playerKey: v.string(),
    displayName: v.string(),
    userId: v.optional(v.id("users")),
    bio: v.optional(v.string()),
    homeRealm: v.optional(v.string()),
    favoriteTaxon: v.optional(v.string()),
    avatarEmblem: v.optional(v.string()),
    avatarColor: v.optional(v.string()),
    avatarMode: v.optional(v.string()),
    signatureSpeciesId: v.optional(v.string()),
    createdAt: v.string(),
    updatedAt: v.string(),
  })
    .index("by_playerKey", ["playerKey"])
    .index("by_userId", ["userId"]),

  leaderboardEntries: defineTable({
    playerKey: v.string(),
    displayName: v.string(),
    mode: v.union(v.literal("daily"), v.literal("birds")),
    period: v.union(v.literal("day"), v.literal("month"), v.literal("all")),
    periodKey: v.string(),
    score: v.number(),
    totalPoints: v.number(),
    avgPerDay: v.number(),
    careerAvg: v.number(),
    daysPlayed: v.number(),
    exactCount: v.number(),
    bestScore: v.number(),
    bestStreak: v.number(),
    currentStreak: v.number(),
    lastDateKey: v.string(),
    completedAt: v.string(),
    avgEligible: v.boolean(),
    sortPoints: v.string(),
    sortAvg: v.string(),
    sortStreak: v.string(),
  })
    .index("by_player", ["playerKey"])
    .index("by_player_board", ["playerKey", "mode", "period", "periodKey"])
    .index("by_board_points", ["mode", "period", "periodKey", "sortPoints"])
    .index("by_board_avg", ["mode", "period", "periodKey", "avgEligible", "sortAvg"])
    .index("by_board_streak", ["mode", "period", "periodKey", "sortStreak"]),

  groupLeaderboardEntries: defineTable({
    groupId: v.id("groups"),
    groupName: v.string(),
    mode: v.union(v.literal("daily"), v.literal("birds")),
    period: v.union(v.literal("day"), v.literal("month"), v.literal("all")),
    periodKey: v.string(),
    activeCount: v.number(),
    memberCount: v.number(),
    totalPoints: v.number(),
    totalRuns: v.number(),
    primaryScore: v.number(),
    eligible: v.boolean(),
    sortKey: v.string(),
  })
    .index("by_group_board", ["groupId", "mode", "period", "periodKey"])
    .index("by_board_eligible", ["mode", "period", "periodKey", "eligible", "sortKey"]),

  rankingSnapshots: defineTable({
    playerKey: v.string(),
    mode: v.union(v.literal("daily"), v.literal("birds")),
    period: v.union(v.literal("day"), v.literal("month"), v.literal("all")),
    periodKey: v.string(),
    rank: v.number(),
    percentile: v.union(v.number(), v.null()),
    score: v.number(),
    totalRanked: v.number(),
    snapshotAt: v.string(),
  })
    .index("by_player_history", ["playerKey", "mode", "period", "periodKey"])
    .index("by_board", ["mode", "period", "periodKey"]),

  groupRankingSnapshots: defineTable({
    groupId: v.id("groups"),
    mode: v.union(v.literal("daily"), v.literal("birds")),
    period: v.union(v.literal("day"), v.literal("month"), v.literal("all")),
    periodKey: v.string(),
    rank: v.number(),
    percentile: v.union(v.number(), v.null()),
    score: v.number(),
    totalRanked: v.number(),
    snapshotAt: v.string(),
  })
    .index("by_group_history", ["groupId", "mode", "period", "periodKey"])
    .index("by_board", ["mode", "period", "periodKey"]),

  rankingBoardStats: defineTable({
    scope: v.union(v.literal("individuals"), v.literal("groups")),
    mode: v.union(v.literal("daily"), v.literal("birds")),
    period: v.union(v.literal("day"), v.literal("month"), v.literal("all")),
    periodKey: v.string(),
    sort: v.union(v.literal("points"), v.literal("avg"), v.literal("streak")),
    totalRanked: v.number(),
  }).index("by_board", ["scope", "mode", "period", "periodKey", "sort"]),

  speciesStats: defineTable({
    speciesId: v.string(),
    timesGuessed: v.number(),
    totalDistanceKm: v.number(),
    exactCount: v.number(),
    instinctAsked: v.number(),
    instinctCorrect: v.number(),
    updatedAt: v.string(),
  }).index("by_speciesId", ["speciesId"]),

  modeRuns: defineTable({
    mode: v.union(v.literal("cousins"), v.literal("connections"), v.literal("transect")),
    playerKey: v.string(),
    userId: v.optional(v.id("users")),
    dateKey: v.string(),
    score: v.number(),
    maxScore: v.number(),
    perfectCount: v.number(),
    mistakes: v.number(),
    detailJson: v.optional(v.string()),
    completedAt: v.string(),
  })
    .index("by_player_mode_date", ["playerKey", "mode", "dateKey"])
    .index("by_mode_date", ["mode", "dateKey"])
    .index("by_player_mode", ["playerKey", "mode"])
    .index("by_user_mode_date", ["userId", "mode", "dateKey"]),

  claimedGuestKeys: defineTable({
    userId: v.id("users"),
    guestId: v.string(),
    playerKey: v.optional(v.string()),
    claimedAt: v.string(),
    mergedRuns: v.number(),
    mergedAtlas: v.number(),
  })
    .index("by_guestId", ["guestId"])
    .index("by_user", ["userId"])
    .index("by_user_guest", ["userId", "guestId"]),

  modeDailyStats: defineTable({
    mode: v.union(v.literal("cousins"), v.literal("connections"), v.literal("transect")),
    dateKey: v.string(),
    totalPlayers: v.number(),
    totalScore: v.number(),
    perfectPlayers: v.number(),
    scoreBuckets: v.array(v.number()),
  }).index("by_mode_date", ["mode", "dateKey"]),

  deepTimeSpecies: defineTable({
    speciesId: v.string(),
    pack: v.union(v.literal("dinosaurs"), v.literal("after"), v.literal("ice"), v.literal("recent")),
    slice: v.string(),
    reveal: v.union(v.literal("plates"), v.literal("ice"), v.literal("islands")),
    commonName: v.string(),
    binomial: v.string(),
    sitesJson: v.string(),
    sourcesJson: v.string(),
  }).index("by_speciesId", ["speciesId"]),

  deepTimePuzzles: defineTable({
    date: v.string(),
    puzzleNumber: v.number(),
    speciesIds: v.array(v.string()),
  }).index("by_date", ["date"]),

  deepTimeRuns: defineTable({
    playerKey: v.string(),
    userId: v.optional(v.id("users")),
    dateKey: v.string(),
    score: v.number(),
    maxScore: v.number(),
    speciesIds: v.array(v.string()),
    detailJson: v.optional(v.string()),
    completedAt: v.string(),
  })
    .index("by_player_date", ["playerKey", "dateKey"])
    .index("by_date", ["dateKey"])
    .index("by_player", ["playerKey"]),

  lifeListSightings: defineTable({
    userId: v.id("users"),
    speciesSlug: v.string(),
    commonName: v.string(),
    scientificName: v.string(),
    sightingType: v.union(v.literal("wild"), v.literal("zoo")),
    sightedDate: v.optional(v.string()),
    location: v.optional(v.string()),
    note: v.optional(v.string()),
    photoStorageId: v.optional(v.id("_storage")),
    isFieldDiscovery: v.optional(v.boolean()),
    taxonomy: v.optional(
      v.object({
        className: v.optional(v.string()),
        order: v.optional(v.string()),
        family: v.optional(v.string()),
      }),
    ),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_species", ["userId", "speciesSlug"]),
});
