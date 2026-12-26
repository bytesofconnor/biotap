import { query } from "./_generated/server";
import { v } from "convex/values";
import { assertDateKey, assertRoundIndex } from "./lib/validate";
import type { Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";

const GROUP_MAX_MEMBERS = 20;

async function playerKeyForUser(ctx: QueryCtx, userId: Id<"users">): Promise<string | null> {
  const profiles = await ctx.db
    .query("playerProfiles")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .take(2);
  return profiles[0]?.playerKey ?? null;
}

export const groupRuns = query({
  args: {
    groupId: v.id("groups"),
    dateKey: v.string(),
    mode: v.union(v.literal("daily"), v.literal("birds")),
    roundIndex: v.number(),
    viewerHasRevealed: v.boolean(),
  },
  returns: v.array(
    v.object({
      id: v.string(),
      displayName: v.string(),
      lng: v.number(),
      lat: v.number(),
      distanceKm: v.number(),
    }),
  ),
  handler: async (ctx, args) => {
    if (!args.viewerHasRevealed) return [];
    const dateKey = assertDateKey(args.dateKey);
    const roundIndex = assertRoundIndex(args.roundIndex);
    const members = await ctx.db
      .query("groupMembers")
      .withIndex("by_group", (q) => q.eq("groupId", args.groupId))
      .take(GROUP_MAX_MEMBERS);
    const pins = [];
    for (const member of members) {
      const playerKey = member.playerKey ?? (member.userId ? await playerKeyForUser(ctx, member.userId) : null);
      let displayName = member.displayName ?? "Naturalist";
      if (member.userId && !member.displayName) {
        const user = await ctx.db.get("users", member.userId);
        displayName = user?.displayName ?? displayName;
      }
      let run = playerKey
        ? await ctx.db
            .query("dailyRuns")
            .withIndex("by_player_date_mode", (q) =>
              q.eq("playerKey", playerKey).eq("dateKey", dateKey).eq("mode", args.mode),
            )
            .unique()
        : null;
      if (!run && member.userId) {
        run = await ctx.db
          .query("dailyRuns")
          .withIndex("by_user_date_mode", (q) =>
            q.eq("userId", member.userId).eq("dateKey", dateKey).eq("mode", args.mode),
          )
          .unique();
      }
      const guess = run?.roundGuesses?.[roundIndex];
      if (!guess) continue;
      pins.push({
        id: playerKey ?? member.userId ?? member._id,
        displayName,
        lng: guess.lng,
        lat: guess.lat,
        distanceKm: guess.distanceKm,
      });
    }
    return pins;
  },
});
