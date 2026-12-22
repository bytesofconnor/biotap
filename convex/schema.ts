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
    mode: v.union(
      v.literal("daily"),
      v.literal("birds"),
      v.literal("endless"),
      v.literal("archive"),
    ),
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
    playerKey: v.string(),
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
  })
    .index("by_player", ["playerKey"])
    .index("by_player_species", ["playerKey", "speciesId"]),
});
