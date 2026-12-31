import { internalMutation, query } from "./_generated/server";
import { v } from "convex/values";
import { assertSpeciesId, CONTROL_CHARS_RE } from "./lib/validate";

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
    return await ctx.db.query("species").take(1000);
  },
});

export const upsert = internalMutation({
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
    const speciesId = assertSpeciesId(args.speciesId);
    const commonName = args.commonName.replace(CONTROL_CHARS_RE, "").replace(/\s+/g, " ").trim();
    if (!commonName || commonName.length > 80) throw new Error("Invalid commonName");
    const binomial = args.binomial.replace(CONTROL_CHARS_RE, "").replace(/\s+/g, " ").trim();
    if (!binomial || binomial.length > 80) throw new Error("Invalid binomial");
    if (!Number.isFinite(args.difficulty) || args.difficulty < 0 || args.difficulty > 10) {
      throw new Error("Invalid difficulty");
    }
    const payload = {
      speciesId,
      commonName,
      binomial,
      taxon: args.taxon,
      realm: args.realm,
      difficulty: args.difficulty,
      microEndemic: args.microEndemic,
    };
    const existing = await ctx.db
      .query("species")
      .withIndex("by_speciesId", (q) => q.eq("speciesId", speciesId))
      .unique();
    if (existing) {
      await ctx.db.patch("species", existing._id, payload);
      return existing._id;
    }
    return await ctx.db.insert("species", payload);
  },
});
