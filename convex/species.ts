import { mutation, query } from "./_generated/server";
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

export const list = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("species"),
      _creationTime: v.number(),
      speciesId: v.string(),
      commonName: v.string(),
      binomial: v.string(),
      taxon,
      realm,
      difficulty: v.number(),
      microEndemic: v.boolean(),
    }),
  ),
  handler: async (ctx) => {
    return await ctx.db.query("species").take(200);
  },
});

export const upsert = mutation({
  args: {
    speciesId: v.string(),
    commonName: v.string(),
    binomial: v.string(),
    taxon,
    realm,
    difficulty: v.number(),
    microEndemic: v.boolean(),
  },
  returns: v.id("species"),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("species")
      .withIndex("by_speciesId", (q) => q.eq("speciesId", args.speciesId))
      .unique();
    if (existing) {
      await ctx.db.patch("species", existing._id, args);
      return existing._id;
    }
    return await ctx.db.insert("species", args);
  },
});
