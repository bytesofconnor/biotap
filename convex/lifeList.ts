import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { assertSpeciesId } from "./lib/validate";

const NAME_MAX = 80;
const SCIENTIFIC_MAX = 120;
const DATE_MAX = 32;
const LOCATION_MAX = 120;
const NOTE_MAX = 180;
const TAXON_MAX = 60;
const LIST_CAP = 300;

const sightingType = v.union(v.literal("wild"), v.literal("zoo"));

const taxonomyValidator = v.object({
  className: v.optional(v.string()),
  order: v.optional(v.string()),
  family: v.optional(v.string()),
});

const sightingReturn = v.object({
  speciesSlug: v.string(),
  commonName: v.string(),
  scientificName: v.string(),
  sightingType,
  sightedDate: v.optional(v.string()),
  location: v.optional(v.string()),
  note: v.optional(v.string()),
  photoStorageId: v.optional(v.id("_storage")),
  photoUrl: v.union(v.string(), v.null()),
  isFieldDiscovery: v.optional(v.boolean()),
  taxonomy: v.optional(taxonomyValidator),
  updatedAt: v.number(),
});

async function requireUserId(ctx: QueryCtx | MutationCtx): Promise<Id<"users">> {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new Error("Sign in to continue.");
  return userId;
}

function cleanOptional(value: string | undefined, max: number): string | undefined {
  if (value == null) return undefined;
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim();
  if (!cleaned) return undefined;
  if (cleaned.length > max) throw new Error("Field is too long");
  return cleaned;
}

function cleanRequired(value: string, max: number, label: string): string {
  const cleaned = cleanOptional(value, max);
  if (!cleaned) throw new Error(`Invalid ${label}`);
  return cleaned;
}

export const listMine = query({
  args: {},
  returns: v.array(sightingReturn),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const rows = await ctx.db
      .query("lifeListSightings")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .take(LIST_CAP);
    return await Promise.all(
      rows.map(async (row) => ({
        speciesSlug: row.speciesSlug,
        commonName: row.commonName,
        scientificName: row.scientificName,
        sightingType: row.sightingType,
        sightedDate: row.sightedDate,
        location: row.location,
        note: row.note,
        photoStorageId: row.photoStorageId,
        photoUrl: row.photoStorageId ? await ctx.storage.getUrl(row.photoStorageId) : null,
        isFieldDiscovery: row.isFieldDiscovery,
        taxonomy: row.taxonomy,
        updatedAt: row.updatedAt,
      })),
    );
  },
});

export const generatePhotoUploadUrl = mutation({
  args: {},
  returns: v.string(),
  handler: async (ctx) => {
    await requireUserId(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const upsertSighting = mutation({
  args: {
    speciesSlug: v.string(),
    commonName: v.string(),
    scientificName: v.string(),
    sightingType,
    sightedDate: v.optional(v.string()),
    location: v.optional(v.string()),
    note: v.optional(v.string()),
    photoStorageId: v.optional(v.id("_storage")),
    isFieldDiscovery: v.optional(v.boolean()),
    taxonomy: v.optional(taxonomyValidator),
    updatedAt: v.optional(v.number()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const speciesSlug = assertSpeciesId(args.speciesSlug);
    const commonName = cleanRequired(args.commonName, NAME_MAX, "commonName");
    const scientificName = cleanRequired(args.scientificName, SCIENTIFIC_MAX, "scientificName");
    const sightedDate = cleanOptional(args.sightedDate, DATE_MAX);
    const location = cleanOptional(args.location, LOCATION_MAX);
    const note = cleanOptional(args.note, NOTE_MAX);
    const taxonomy = args.taxonomy
      ? {
          className: cleanOptional(args.taxonomy.className, TAXON_MAX),
          order: cleanOptional(args.taxonomy.order, TAXON_MAX),
          family: cleanOptional(args.taxonomy.family, TAXON_MAX),
        }
      : undefined;
    const updatedAt =
      typeof args.updatedAt === "number" && Number.isFinite(args.updatedAt) ? args.updatedAt : Date.now();

    const existing = await ctx.db
      .query("lifeListSightings")
      .withIndex("by_user_species", (q) => q.eq("userId", userId).eq("speciesSlug", speciesSlug))
      .unique();

    const fields = {
      userId,
      speciesSlug,
      commonName,
      scientificName,
      sightingType: args.sightingType,
      sightedDate,
      location,
      note,
      photoStorageId: args.photoStorageId ?? existing?.photoStorageId,
      isFieldDiscovery: args.isFieldDiscovery,
      taxonomy,
      updatedAt,
    };

    if (existing) {
      if (existing.photoStorageId && args.photoStorageId && existing.photoStorageId !== args.photoStorageId) {
        await ctx.storage.delete(existing.photoStorageId);
      }
      await ctx.db.patch(existing._id, fields);
      return null;
    }

    const count = (
      await ctx.db
        .query("lifeListSightings")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .take(LIST_CAP)
    ).length;
    if (count >= LIST_CAP) throw new Error("Life List is full");
    await ctx.db.insert("lifeListSightings", fields);
    return null;
  },
});

export const removeSighting = mutation({
  args: { speciesSlug: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const speciesSlug = assertSpeciesId(args.speciesSlug);
    const existing = await ctx.db
      .query("lifeListSightings")
      .withIndex("by_user_species", (q) => q.eq("userId", userId).eq("speciesSlug", speciesSlug))
      .unique();
    if (!existing) return null;
    if (existing.photoStorageId) {
      await ctx.storage.delete(existing.photoStorageId);
    }
    await ctx.db.delete(existing._id);
    return null;
  },
});
