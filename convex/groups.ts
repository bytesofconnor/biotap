import { internalMutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";
import { assertDateKey, assertGroupName, assertInviteCode } from "./lib/validate";

const GROUP_MAX_MEMBERS = 20;
const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateInviteCode(): string {
  let code = "";
  for (let i = 0; i < 8; i += 1) {
    code += INVITE_ALPHABET[Math.floor(Math.random() * INVITE_ALPHABET.length)] ?? "A";
  }
  return code;
}

export const createGroup = internalMutation({
  args: {
    name: v.string(),
    ownerId: v.id("users"),
  },
  returns: v.object({
    groupId: v.id("groups"),
    inviteCode: v.string(),
  }),
  handler: async (ctx, args) => {
    const owner = await ctx.db.get("users", args.ownerId);
    if (!owner) throw new Error("Sign in to create a group.");
    const name = assertGroupName(args.name);
    let inviteCode = generateInviteCode();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const clash = await ctx.db
        .query("groups")
        .withIndex("by_invite", (q) => q.eq("inviteCode", inviteCode))
        .unique();
      if (!clash) break;
      inviteCode = generateInviteCode();
    }
    const groupId = await ctx.db.insert("groups", {
      name,
      inviteCode,
      ownerId: args.ownerId,
      maxMembers: GROUP_MAX_MEMBERS,
      createdAt: new Date().toISOString(),
    });
    await ctx.db.insert("groupMembers", {
      groupId,
      userId: args.ownerId,
      role: "owner",
      joinedAt: new Date().toISOString(),
    });
    return { groupId, inviteCode };
  },
});

export const joinGroupByCode = internalMutation({
  args: {
    inviteCode: v.string(),
    userId: v.id("users"),
  },
  returns: v.id("groups"),
  handler: async (ctx, args) => {
    const inviteCode = assertInviteCode(args.inviteCode);
    const group = await ctx.db
      .query("groups")
      .withIndex("by_invite", (q) => q.eq("inviteCode", inviteCode))
      .unique();
    if (!group) throw new Error("No group matches that invite code.");
    const existing = await ctx.db
      .query("groupMembers")
      .withIndex("by_group_user", (q) => q.eq("groupId", group._id).eq("userId", args.userId))
      .unique();
    if (existing) return group._id;
    const members = await ctx.db
      .query("groupMembers")
      .withIndex("by_group", (q) => q.eq("groupId", group._id))
      .take(GROUP_MAX_MEMBERS + 1);
    if (members.length >= Math.min(group.maxMembers, GROUP_MAX_MEMBERS)) {
      throw new Error("This group has reached its maximum of 20 members.");
    }
    await ctx.db.insert("groupMembers", {
      groupId: group._id,
      userId: args.userId,
      role: "member",
      joinedAt: new Date().toISOString(),
    });
    return group._id;
  },
});

export const getGroupDailyBoard = internalQuery({
  args: {
    groupId: v.id("groups"),
    dateKey: v.string(),
  },
  returns: v.array(
    v.object({
      userId: v.id("users"),
      displayName: v.string(),
      score: v.union(v.number(), v.null()),
    }),
  ),
  handler: async (ctx, args) => {
    const dateKey = assertDateKey(args.dateKey);
    const members = await ctx.db
      .query("groupMembers")
      .withIndex("by_group", (q) => q.eq("groupId", args.groupId))
      .take(GROUP_MAX_MEMBERS);
    const rows = [];
    for (const member of members) {
      const user = await ctx.db.get("users", member.userId);
      const run = await ctx.db
        .query("dailyRuns")
        .withIndex("by_user_date_mode", (q) =>
          q.eq("userId", member.userId).eq("dateKey", dateKey).eq("mode", "daily"),
        )
        .unique();
      rows.push({
        userId: member.userId,
        displayName: user?.displayName ?? "Naturalist",
        score: run?.totalScore ?? null,
      });
    }
    return rows.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  },
});
