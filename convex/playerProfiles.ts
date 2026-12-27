import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { MutationCtx } from "./_generated/server";
import { sanitizePlayerKey } from "../src/domain/groups";
import {
  BIO_MAX,
  sanitizeBio,
  sanitizeDossierDisplayName,
  sanitizeFieldDossier,
  validateFieldDossierPatch,
} from "../src/domain/fieldDossier";
import { sanitizePublicDisplayName } from "../src/domain/rankings";

const profilePublic = v.object({
  playerKey: v.string(),
  displayName: v.string(),
  bio: v.string(),
  homeRealm: v.string(),
  favoriteTaxon: v.string(),
  avatarEmblem: v.string(),
  avatarColor: v.string(),
  avatarMode: v.string(),
  signatureSpeciesId: v.string(),
  updatedAt: v.string(),
});

function requirePlayerKey(value: string): string {
  const playerKey = sanitizePlayerKey(value);
  if (!playerKey) throw new Error("A field notebook key is required.");
  return playerKey;
}

async function propagateIdentity(
  ctx: MutationCtx,
  playerKey: string,
  displayName: string,
  avatarEmblem: string,
  avatarColor: string,
) {
  const memberships = await ctx.db
    .query("groupMembers")
    .withIndex("by_playerKey", (q) => q.eq("playerKey", playerKey))
    .take(40);
  for (const membership of memberships) {
    await ctx.db.patch("groupMembers", membership._id, {
      displayName,
      avatarEmblem,
      avatarColor,
    });
  }
  const publicName = sanitizePublicDisplayName(displayName, playerKey);
  const entries = await ctx.db
    .query("leaderboardEntries")
    .withIndex("by_player", (q) => q.eq("playerKey", playerKey))
    .take(200);
  for (const entry of entries) {
    if (entry.displayName !== publicName) {
      await ctx.db.patch("leaderboardEntries", entry._id, { displayName: publicName });
    }
  }
}

export const getPlayerProfile = query({
  args: { playerKey: v.string() },
  returns: v.union(profilePublic, v.null()),
  handler: async (ctx, args) => {
    const playerKey = sanitizePlayerKey(args.playerKey);
    if (!playerKey) return null;
    const profile = await ctx.db
      .query("playerProfiles")
      .withIndex("by_playerKey", (q) => q.eq("playerKey", playerKey))
      .unique();
    if (!profile) return null;
    const dossier = sanitizeFieldDossier({
      displayName: profile.displayName,
      bio: profile.bio,
      homeRealm: profile.homeRealm as never,
      favoriteTaxon: profile.favoriteTaxon as never,
      avatarEmblem: profile.avatarEmblem as never,
      avatarColor: profile.avatarColor as never,
      avatarMode: profile.avatarMode as never,
      signatureSpeciesId: profile.signatureSpeciesId,
    });
    return {
      playerKey,
      displayName: dossier.displayName,
      bio: dossier.bio,
      homeRealm: dossier.homeRealm,
      favoriteTaxon: dossier.favoriteTaxon,
      avatarEmblem: dossier.avatarEmblem,
      avatarColor: dossier.avatarColor,
      avatarMode: dossier.avatarMode,
      signatureSpeciesId: dossier.signatureSpeciesId,
      updatedAt: profile.updatedAt,
    };
  },
});

export const updatePlayerProfile = mutation({
  args: {
    playerKey: v.string(),
    displayName: v.optional(v.string()),
    bio: v.optional(v.string()),
    homeRealm: v.optional(v.string()),
    favoriteTaxon: v.optional(v.string()),
    avatarEmblem: v.optional(v.string()),
    avatarColor: v.optional(v.string()),
    avatarMode: v.optional(v.string()),
    signatureSpeciesId: v.optional(v.string()),
    userId: v.optional(v.id("users")),
  },
  returns: profilePublic,
  handler: async (ctx, args) => {
    const playerKey = requirePlayerKey(args.playerKey);
    if (args.bio != null && sanitizeBio(args.bio).length > BIO_MAX) {
      throw new Error(`Field notes can be up to ${BIO_MAX} characters.`);
    }
    const existing = await ctx.db
      .query("playerProfiles")
      .withIndex("by_playerKey", (q) => q.eq("playerKey", playerKey))
      .unique();
    const next = validateFieldDossierPatch({
      displayName: args.displayName ?? existing?.displayName,
      bio: args.bio ?? existing?.bio,
      homeRealm: args.homeRealm ?? existing?.homeRealm,
      favoriteTaxon: args.favoriteTaxon ?? existing?.favoriteTaxon,
      avatarEmblem: args.avatarEmblem ?? existing?.avatarEmblem,
      avatarColor: args.avatarColor ?? existing?.avatarColor,
      avatarMode: args.avatarMode ?? existing?.avatarMode,
      signatureSpeciesId: args.signatureSpeciesId ?? existing?.signatureSpeciesId,
    });
    const displayName = sanitizeDossierDisplayName(next.displayName);
    const nowIso = new Date().toISOString();
    const authUserId = (await getAuthUserId(ctx)) ?? undefined;
    if (existing) {
      await ctx.db.patch("playerProfiles", existing._id, {
        displayName,
        bio: next.bio,
        homeRealm: next.homeRealm || undefined,
        favoriteTaxon: next.favoriteTaxon || undefined,
        avatarEmblem: next.avatarEmblem,
        avatarColor: next.avatarColor,
        avatarMode: next.avatarMode,
        signatureSpeciesId: next.signatureSpeciesId,
        userId: authUserId ?? existing.userId,
        updatedAt: nowIso,
      });
    } else {
      await ctx.db.insert("playerProfiles", {
        playerKey,
        displayName,
        bio: next.bio,
        homeRealm: next.homeRealm || undefined,
        favoriteTaxon: next.favoriteTaxon || undefined,
        avatarEmblem: next.avatarEmblem,
        avatarColor: next.avatarColor,
        avatarMode: next.avatarMode,
        signatureSpeciesId: next.signatureSpeciesId,
        userId: authUserId,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
    await propagateIdentity(ctx, playerKey, displayName, next.avatarEmblem, next.avatarColor);
    return {
      playerKey,
      displayName,
      bio: next.bio,
      homeRealm: next.homeRealm,
      favoriteTaxon: next.favoriteTaxon,
      avatarEmblem: next.avatarEmblem,
      avatarColor: next.avatarColor,
      avatarMode: next.avatarMode,
      signatureSpeciesId: next.signatureSpeciesId,
      updatedAt: nowIso,
    };
  },
});

export const deletePlayerProfile = mutation({
  args: { playerKey: v.string() },
  returns: v.object({ leftGroups: v.number(), archivedGroups: v.number() }),
  handler: async (ctx, args) => {
    const playerKey = requirePlayerKey(args.playerKey);
    const memberships = await ctx.db
      .query("groupMembers")
      .withIndex("by_playerKey", (q) => q.eq("playerKey", playerKey))
      .take(40);
    let leftGroups = 0;
    let archivedGroups = 0;
    const nowIso = new Date().toISOString();
    for (const membership of memberships) {
      const group = await ctx.db.get("groups", membership.groupId);
      const members = group
        ? await ctx.db
            .query("groupMembers")
            .withIndex("by_group", (q) => q.eq("groupId", membership.groupId))
            .take(20)
        : [];
      if (group && !group.archivedAt && (membership.role === "owner" || group.ownerPlayerKey === playerKey)) {
        if (members.length <= 1) {
          await ctx.db.delete("groupMembers", membership._id);
          await ctx.db.patch("groups", group._id, { archivedAt: nowIso, updatedAt: nowIso });
          archivedGroups += 1;
        } else {
          const successor = members.find((member) => member._id !== membership._id);
          if (successor) {
            await ctx.db.patch("groupMembers", successor._id, { role: "owner" });
            await ctx.db.patch("groups", group._id, {
              ownerPlayerKey: successor.playerKey,
              ownerId: successor.userId,
              updatedAt: nowIso,
            });
          }
          await ctx.db.delete("groupMembers", membership._id);
          leftGroups += 1;
        }
      } else {
        await ctx.db.delete("groupMembers", membership._id);
        leftGroups += 1;
      }
    }
    const profile = await ctx.db
      .query("playerProfiles")
      .withIndex("by_playerKey", (q) => q.eq("playerKey", playerKey))
      .unique();
    if (profile) await ctx.db.delete("playerProfiles", profile._id);
    return { leftGroups, archivedGroups };
  },
});
