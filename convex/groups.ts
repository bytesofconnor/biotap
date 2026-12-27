import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import {
  GROUP_MAX_MEMBERS,
  generateInviteCode,
  groupNameKey,
  isValidInviteCode,
  normalizeGroupEmblem,
  normalizeInviteCode,
  validateGroupDescription,
  validateGroupName,
} from "../src/domain/groups";
import { parsePlayerKey } from "../src/domain/playerKey";
import { assertDateKey } from "./lib/validate";

const memberPublic = v.object({
  playerKey: v.string(),
  displayName: v.string(),
  role: v.union(v.literal("owner"), v.literal("member")),
  joinedAt: v.string(),
  avatarEmblem: v.union(v.string(), v.null()),
  avatarColor: v.union(v.string(), v.null()),
  score: v.union(v.number(), v.null()),
});

const groupPublic = v.object({
  groupId: v.id("groups"),
  name: v.string(),
  inviteCode: v.string(),
  description: v.string(),
  emblem: v.string(),
  ownerPlayerKey: v.string(),
  maxMembers: v.number(),
  createdAt: v.string(),
  updatedAt: v.union(v.string(), v.null()),
  archivedAt: v.union(v.string(), v.null()),
  members: v.array(memberPublic),
});

function nowIso(): string {
  return new Date().toISOString();
}

function requirePlayerKey(value: string): string {
  const playerKey = parsePlayerKey(value);
  if (!playerKey) throw new Error("A field notebook key is required.");
  return playerKey;
}

function memberIdentity(member: Doc<"groupMembers">): string {
  return member.playerKey ?? member.userId ?? member._id;
}

async function uniqueInviteCode(ctx: MutationCtx): Promise<string> {
  let inviteCode = generateInviteCode();
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const clash = await ctx.db
      .query("groups")
      .withIndex("by_invite", (q) => q.eq("inviteCode", inviteCode))
      .unique();
    if (!clash) return inviteCode;
    inviteCode = generateInviteCode();
  }
  throw new Error("Could not create an invite code. Try again.");
}

async function loadMembers(ctx: QueryCtx | MutationCtx, groupId: Id<"groups">) {
  return await ctx.db
    .query("groupMembers")
    .withIndex("by_group", (q) => q.eq("groupId", groupId))
    .take(GROUP_MAX_MEMBERS);
}

async function findMembership(
  ctx: QueryCtx | MutationCtx,
  groupId: Id<"groups">,
  playerKey: string,
  userId?: Id<"users">,
) {
  const byPlayer = await ctx.db
    .query("groupMembers")
    .withIndex("by_group_playerKey", (q) => q.eq("groupId", groupId).eq("playerKey", playerKey))
    .unique();
  if (byPlayer) return byPlayer;
  if (!userId) return null;
  return await ctx.db
    .query("groupMembers")
    .withIndex("by_group_user", (q) => q.eq("groupId", groupId).eq("userId", userId))
    .unique();
}

async function findGroupByInvite(ctx: QueryCtx | MutationCtx, inviteCode: string) {
  const group = await ctx.db
    .query("groups")
    .withIndex("by_invite", (q) => q.eq("inviteCode", inviteCode))
    .unique();
  if (!group || group.archivedAt) return null;
  return group;
}

async function ownerDuplicate(
  ctx: MutationCtx,
  playerKey: string,
  name: string,
  ignoreGroupId?: Id<"groups">,
) {
  const owned = await ctx.db
    .query("groups")
    .withIndex("by_ownerPlayerKey", (q) => q.eq("ownerPlayerKey", playerKey))
    .take(40);
  const key = groupNameKey(name);
  return owned.find((group) => !group.archivedAt && group._id !== ignoreGroupId && groupNameKey(group.name) === key);
}

function isOwner(group: Doc<"groups">, member: Doc<"groupMembers"> | null, playerKey: string): boolean {
  if (group.ownerPlayerKey && group.ownerPlayerKey === playerKey) return true;
  return member?.role === "owner" && (member.playerKey === playerKey || !member.playerKey);
}

async function serializeGroup(
  ctx: QueryCtx | MutationCtx,
  group: Doc<"groups">,
  dateKey?: string,
) {
  const members = await loadMembers(ctx, group._id);
  const rows = [];
  for (const member of members) {
    const playerKey = member.playerKey ?? (member.userId ? await playerKeyForUser(ctx, member.userId) : null);
    let displayName = member.displayName ?? "Naturalist";
    if (member.userId && !member.displayName) {
      const user = await ctx.db.get("users", member.userId);
      displayName = user?.displayName ?? displayName;
    }
    if (playerKey && !member.displayName) {
      const profile = await ctx.db
        .query("playerProfiles")
        .withIndex("by_playerKey", (q) => q.eq("playerKey", playerKey))
        .unique();
      if (profile?.displayName) displayName = profile.displayName;
    }
    let score: number | null = null;
    if (dateKey && playerKey) {
      const run = await ctx.db
        .query("dailyRuns")
        .withIndex("by_player_date_mode", (q) =>
          q.eq("playerKey", playerKey).eq("dateKey", dateKey).eq("mode", "daily"),
        )
        .unique();
      score = run?.totalScore ?? null;
    } else if (dateKey && member.userId) {
      const run = await ctx.db
        .query("dailyRuns")
        .withIndex("by_user_date_mode", (q) =>
          q.eq("userId", member.userId).eq("dateKey", dateKey).eq("mode", "daily"),
        )
        .unique();
      score = run?.totalScore ?? null;
    }
    rows.push({
      playerKey: playerKey ?? memberIdentity(member),
      displayName,
      role: member.role,
      joinedAt: member.joinedAt,
      avatarEmblem: member.avatarEmblem ?? null,
      avatarColor: member.avatarColor ?? null,
      score,
    });
  }
  rows.sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.displayName.localeCompare(b.displayName));
  return {
    groupId: group._id,
    name: group.name,
    inviteCode: group.inviteCode,
    description: group.description ?? "",
    emblem: group.emblem ?? "compass",
    ownerPlayerKey: group.ownerPlayerKey ?? "",
    maxMembers: group.maxMembers,
    createdAt: group.createdAt,
    updatedAt: group.updatedAt ?? null,
    archivedAt: group.archivedAt ?? null,
    members: rows,
  };
}

async function playerKeyForUser(ctx: QueryCtx | MutationCtx, userId: Id<"users">): Promise<string | null> {
  const profiles = await ctx.db
    .query("playerProfiles")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .take(2);
  return profiles[0]?.playerKey ?? null;
}

async function requireOwner(
  ctx: MutationCtx,
  group: Doc<"groups">,
  playerKey: string,
): Promise<Doc<"groupMembers">> {
  const member = await findMembership(ctx, group._id, playerKey);
  if (!member || !isOwner(group, member, playerKey)) {
    throw new Error("Only the group owner can do that.");
  }
  return member;
}

async function requireSignedInUser(ctx: MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new Error("Sign in to use this group action.");
  const user = await ctx.db.get("users", userId);
  if (!user) throw new Error("Sign in to use this group action.");
  return { userId, user };
}

export const createGroup = mutation({
  args: {
    name: v.string(),
    ownerId: v.optional(v.id("users")),
    description: v.optional(v.string()),
    emblem: v.optional(v.string()),
  },
  returns: v.object({
    groupId: v.id("groups"),
    inviteCode: v.string(),
  }),
  handler: async (ctx, args) => {
    const { userId: ownerId, user: owner } = await requireSignedInUser(ctx);
    const name = validateGroupName(args.name.trim() || "Field Circle");
    const inviteCode = await uniqueInviteCode(ctx);
    const createdAt = nowIso();
    const groupId = await ctx.db.insert("groups", {
      name,
      inviteCode,
      ownerId,
      description: validateGroupDescription(args.description),
      emblem: normalizeGroupEmblem(args.emblem),
      maxMembers: GROUP_MAX_MEMBERS,
      createdAt,
      updatedAt: createdAt,
    });
    await ctx.db.insert("groupMembers", {
      groupId,
      userId: ownerId,
      displayName: owner.displayName ?? owner.name,
      role: "owner",
      joinedAt: createdAt,
    });
    return { groupId, inviteCode };
  },
});

export const joinGroupByCode = mutation({
  args: {
    inviteCode: v.string(),
    userId: v.optional(v.id("users")),
  },
  returns: v.id("groups"),
  handler: async (ctx, args) => {
    const { userId, user } = await requireSignedInUser(ctx);
    const inviteCode = normalizeInviteCode(args.inviteCode);
    const group = await findGroupByInvite(ctx, inviteCode);
    if (!group) throw new Error("No group matches that invite code.");
    const existing = await ctx.db
      .query("groupMembers")
      .withIndex("by_group_user", (q) => q.eq("groupId", group._id).eq("userId", userId))
      .unique();
    if (existing) return group._id;
    const members = await loadMembers(ctx, group._id);
    if (members.length >= Math.min(group.maxMembers, GROUP_MAX_MEMBERS)) {
      throw new Error("This group has reached its maximum of 20 members.");
    }
    await ctx.db.insert("groupMembers", {
      groupId: group._id,
      userId,
      displayName: user.displayName ?? user.name,
      role: "member",
      joinedAt: nowIso(),
    });
    return group._id;
  },
});

export const createPlayerGroup = mutation({
  args: {
    playerKey: v.string(),
    displayName: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    emblem: v.optional(v.string()),
    avatarEmblem: v.optional(v.string()),
    avatarColor: v.optional(v.string()),
    userId: v.optional(v.id("users")),
  },
  returns: v.object({
    groupId: v.id("groups"),
    inviteCode: v.string(),
  }),
  handler: async (ctx, args) => {
    const playerKey = requirePlayerKey(args.playerKey);
    const userId = (await getAuthUserId(ctx)) ?? undefined;
    const name = validateGroupName(args.name);
    const duplicate = await ownerDuplicate(ctx, playerKey, name);
    if (duplicate) throw new Error(`A group named "${duplicate.name}" already exists.`);
    const inviteCode = await uniqueInviteCode(ctx);
    const createdAt = nowIso();
    const groupId = await ctx.db.insert("groups", {
      name,
      inviteCode,
      ownerId: userId,
      ownerPlayerKey: playerKey,
      description: validateGroupDescription(args.description),
      emblem: normalizeGroupEmblem(args.emblem),
      maxMembers: GROUP_MAX_MEMBERS,
      createdAt,
      updatedAt: createdAt,
    });
    await ctx.db.insert("groupMembers", {
      groupId,
      userId,
      playerKey,
      displayName: args.displayName.trim() || "Naturalist",
      avatarEmblem: args.avatarEmblem,
      avatarColor: args.avatarColor,
      role: "owner",
      joinedAt: createdAt,
    });
    return { groupId, inviteCode };
  },
});

export const joinPlayerGroup = mutation({
  args: {
    inviteCode: v.string(),
    playerKey: v.string(),
    displayName: v.string(),
    avatarEmblem: v.optional(v.string()),
    avatarColor: v.optional(v.string()),
    userId: v.optional(v.id("users")),
  },
  returns: v.object({
    groupId: v.id("groups"),
    inviteCode: v.string(),
    alreadyMember: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const playerKey = requirePlayerKey(args.playerKey);
    const userId = (await getAuthUserId(ctx)) ?? undefined;
    const inviteCode = normalizeInviteCode(args.inviteCode);
    if (!isValidInviteCode(inviteCode)) throw new Error("Enter a valid 8-character invite code.");
    const group = await findGroupByInvite(ctx, inviteCode);
    if (!group) throw new Error("No group matches that invite code.");
    const existing = await findMembership(ctx, group._id, playerKey, userId);
    if (existing) {
      if (!existing.playerKey) {
        await ctx.db.patch("groupMembers", existing._id, {
          playerKey,
          displayName: args.displayName.trim() || existing.displayName,
        });
      }
      return { groupId: group._id, inviteCode: group.inviteCode, alreadyMember: true };
    }
    const members = await loadMembers(ctx, group._id);
    if (members.length >= Math.min(group.maxMembers, GROUP_MAX_MEMBERS)) {
      throw new Error("This group has reached its maximum of 20 members.");
    }
    await ctx.db.insert("groupMembers", {
      groupId: group._id,
      userId,
      playerKey,
      displayName: args.displayName.trim() || "Naturalist",
      avatarEmblem: args.avatarEmblem,
      avatarColor: args.avatarColor,
      role: "member",
      joinedAt: nowIso(),
    });
    return { groupId: group._id, inviteCode: group.inviteCode, alreadyMember: false };
  },
});

export const leavePlayerGroup = mutation({
  args: {
    inviteCode: v.string(),
    playerKey: v.string(),
  },
  returns: v.object({ archived: v.boolean() }),
  handler: async (ctx, args) => {
    const playerKey = requirePlayerKey(args.playerKey);
    const group = await findGroupByInvite(ctx, normalizeInviteCode(args.inviteCode));
    if (!group) throw new Error("No group matches that invite code.");
    const member = await findMembership(ctx, group._id, playerKey);
    if (!member) throw new Error("You are not in this group.");
    const members = await loadMembers(ctx, group._id);
    if (isOwner(group, member, playerKey)) {
      if (members.length > 1) {
        throw new Error("Transfer ownership or delete the group before leaving.");
      }
      await ctx.db.delete("groupMembers", member._id);
      await ctx.db.patch("groups", group._id, { archivedAt: nowIso(), updatedAt: nowIso() });
      return { archived: true };
    }
    await ctx.db.delete("groupMembers", member._id);
    await ctx.db.patch("groups", group._id, { updatedAt: nowIso() });
    return { archived: false };
  },
});

export const updatePlayerGroup = mutation({
  args: {
    inviteCode: v.string(),
    playerKey: v.string(),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    emblem: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const playerKey = requirePlayerKey(args.playerKey);
    const group = await findGroupByInvite(ctx, normalizeInviteCode(args.inviteCode));
    if (!group) throw new Error("No group matches that invite code.");
    await requireOwner(ctx, group, playerKey);
    const patch: {
      name?: string;
      description?: string;
      emblem?: string;
      updatedAt: string;
    } = { updatedAt: nowIso() };
    if (args.name != null) {
      const name = validateGroupName(args.name);
      const duplicate = await ownerDuplicate(ctx, playerKey, name, group._id);
      if (duplicate) throw new Error(`A group named "${duplicate.name}" already exists.`);
      patch.name = name;
    }
    if (args.description != null) patch.description = validateGroupDescription(args.description);
    if (args.emblem != null) patch.emblem = normalizeGroupEmblem(args.emblem);
    await ctx.db.patch("groups", group._id, patch);
    return null;
  },
});

export const rotatePlayerInvite = mutation({
  args: {
    inviteCode: v.string(),
    playerKey: v.string(),
  },
  returns: v.object({ inviteCode: v.string() }),
  handler: async (ctx, args) => {
    const playerKey = requirePlayerKey(args.playerKey);
    const group = await findGroupByInvite(ctx, normalizeInviteCode(args.inviteCode));
    if (!group) throw new Error("No group matches that invite code.");
    await requireOwner(ctx, group, playerKey);
    const inviteCode = await uniqueInviteCode(ctx);
    await ctx.db.patch("groups", group._id, { inviteCode, updatedAt: nowIso() });
    return { inviteCode };
  },
});

export const removePlayerMember = mutation({
  args: {
    inviteCode: v.string(),
    playerKey: v.string(),
    memberPlayerKey: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const playerKey = requirePlayerKey(args.playerKey);
    const memberPlayerKey = requirePlayerKey(args.memberPlayerKey);
    const group = await findGroupByInvite(ctx, normalizeInviteCode(args.inviteCode));
    if (!group) throw new Error("No group matches that invite code.");
    await requireOwner(ctx, group, playerKey);
    if (memberPlayerKey === playerKey) throw new Error("Owners leave by deleting the group or transferring ownership.");
    const member = await findMembership(ctx, group._id, memberPlayerKey);
    if (!member) throw new Error("That naturalist is not in this group.");
    await ctx.db.delete("groupMembers", member._id);
    await ctx.db.patch("groups", group._id, { updatedAt: nowIso() });
    return null;
  },
});

export const transferPlayerOwnership = mutation({
  args: {
    inviteCode: v.string(),
    playerKey: v.string(),
    nextOwnerPlayerKey: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const playerKey = requirePlayerKey(args.playerKey);
    const nextOwnerPlayerKey = requirePlayerKey(args.nextOwnerPlayerKey);
    const group = await findGroupByInvite(ctx, normalizeInviteCode(args.inviteCode));
    if (!group) throw new Error("No group matches that invite code.");
    const owner = await requireOwner(ctx, group, playerKey);
    if (nextOwnerPlayerKey === playerKey) throw new Error("Choose another member to own this group.");
    const next = await findMembership(ctx, group._id, nextOwnerPlayerKey);
    if (!next) throw new Error("That naturalist is not in this group.");
    await ctx.db.patch("groupMembers", owner._id, { role: "member" });
    await ctx.db.patch("groupMembers", next._id, { role: "owner" });
    await ctx.db.patch("groups", group._id, {
      ownerPlayerKey: nextOwnerPlayerKey,
      ownerId: next.userId,
      updatedAt: nowIso(),
    });
    return null;
  },
});

export const archivePlayerGroup = mutation({
  args: {
    inviteCode: v.string(),
    playerKey: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const playerKey = requirePlayerKey(args.playerKey);
    const group = await findGroupByInvite(ctx, normalizeInviteCode(args.inviteCode));
    if (!group) throw new Error("No group matches that invite code.");
    await requireOwner(ctx, group, playerKey);
    const members = await loadMembers(ctx, group._id);
    for (const member of members) {
      await ctx.db.delete("groupMembers", member._id);
    }
    await ctx.db.patch("groups", group._id, { archivedAt: nowIso(), updatedAt: nowIso() });
    return null;
  },
});

export const listPlayerGroups = query({
  args: {
    playerKey: v.string(),
    dateKey: v.optional(v.string()),
  },
  returns: v.array(groupPublic),
  handler: async (ctx, args) => {
    const playerKey = parsePlayerKey(args.playerKey);
    if (!playerKey) return [];
    const dateKey = args.dateKey ? assertDateKey(args.dateKey) : undefined;
    const memberships = await ctx.db
      .query("groupMembers")
      .withIndex("by_playerKey", (q) => q.eq("playerKey", playerKey))
      .take(40);
    const groups = [];
    for (const membership of memberships) {
      const group = await ctx.db.get("groups", membership.groupId);
      if (!group || group.archivedAt) continue;
      groups.push(await serializeGroup(ctx, group, dateKey));
    }
    return groups;
  },
});

export const getPlayerGroup = query({
  args: {
    inviteCode: v.string(),
    dateKey: v.optional(v.string()),
  },
  returns: v.union(groupPublic, v.null()),
  handler: async (ctx, args) => {
    const inviteCode = normalizeInviteCode(args.inviteCode);
    if (!isValidInviteCode(inviteCode)) return null;
    const group = await findGroupByInvite(ctx, inviteCode);
    if (!group) return null;
    const dateKey = args.dateKey ? assertDateKey(args.dateKey) : undefined;
    return await serializeGroup(ctx, group, dateKey);
  },
});

export const getGroupDailyBoard = query({
  args: {
    groupId: v.id("groups"),
    dateKey: v.string(),
  },
  returns: v.array(
    v.object({
      userId: v.union(v.id("users"), v.null()),
      playerKey: v.union(v.string(), v.null()),
      displayName: v.string(),
      score: v.union(v.number(), v.null()),
    }),
  ),
  handler: async (ctx, args) => {
    const dateKey = assertDateKey(args.dateKey);
    const members = await loadMembers(ctx, args.groupId);
    const rows = [];
    for (const member of members) {
      const playerKey = member.playerKey ?? (member.userId ? await playerKeyForUser(ctx, member.userId) : null);
      let displayName = member.displayName ?? "Naturalist";
      if (member.userId && !member.displayName) {
        const user = await ctx.db.get("users", member.userId);
        displayName = user?.displayName ?? displayName;
      }
      let score: number | null = null;
      if (playerKey) {
        const run = await ctx.db
          .query("dailyRuns")
          .withIndex("by_player_date_mode", (q) =>
            q.eq("playerKey", playerKey).eq("dateKey", dateKey).eq("mode", "daily"),
          )
          .unique();
        score = run?.totalScore ?? null;
      }
      if (score == null && member.userId) {
        const run = await ctx.db
          .query("dailyRuns")
          .withIndex("by_user_date_mode", (q) =>
            q.eq("userId", member.userId).eq("dateKey", dateKey).eq("mode", "daily"),
          )
          .unique();
        score = run?.totalScore ?? null;
      }
      rows.push({
        userId: member.userId ?? null,
        playerKey,
        displayName,
        score,
      });
    }
    return rows.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  },
});
