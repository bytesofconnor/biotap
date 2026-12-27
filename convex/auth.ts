import Google from "@auth/core/providers/google";
import { convexAuth } from "@convex-dev/auth/server";
import { sanitizePublicDisplayName } from "../src/domain/rankings";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

async function fillAccountDefaults(
  ctx: MutationCtx,
  userId: Id<"users">,
  profile: Record<string, unknown>,
): Promise<void> {
  const user = await ctx.db.get("users", userId);
  if (!user) return;
  const googleId = asString(profile.googleId) ?? user.googleId;
  const fallbackName = sanitizePublicDisplayName(
    asString(profile.name) ?? user.displayName ?? user.name,
    googleId ?? userId,
  );
  await ctx.db.patch("users", userId, {
    googleId,
    displayName: user.displayName ?? fallbackName,
    plan: user.plan ?? "free",
    streak: user.streak ?? 0,
    bestDaily: user.bestDaily ?? 0,
    name: asString(profile.name) ?? user.name,
    image: asString(profile.image) ?? user.image,
    email: asString(profile.email) ?? user.email,
  });
}

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Google({
      profile(googleProfile) {
        return {
          id: googleProfile.sub,
          name: googleProfile.name,
          email: googleProfile.email,
          image: googleProfile.picture,
          googleId: googleProfile.sub,
        };
      },
    }),
  ],
  callbacks: {
    async createOrUpdateUser(ctx, args) {
      const mutationCtx = ctx as unknown as MutationCtx;
      const googleId = asString(args.profile.googleId);
      if (args.existingUserId) {
        await fillAccountDefaults(mutationCtx, args.existingUserId as Id<"users">, args.profile);
        return args.existingUserId;
      }

      if (googleId) {
        const legacy = await mutationCtx.db
          .query("users")
          .withIndex("by_googleId", (q) => q.eq("googleId", googleId))
          .unique();
        if (legacy) {
          await fillAccountDefaults(mutationCtx, legacy._id, args.profile);
          return legacy._id;
        }
      }

      const email = asString(args.profile.email);
      if (email) {
        const byEmail = await mutationCtx.db
          .query("users")
          .withIndex("email", (q) => q.eq("email", email))
          .take(2);
        if (byEmail.length === 1 && byEmail[0]) {
          await fillAccountDefaults(mutationCtx, byEmail[0]._id, args.profile);
          return byEmail[0]._id;
        }
      }

      const displayName = sanitizePublicDisplayName(asString(args.profile.name), googleId ?? "google");
      return await mutationCtx.db.insert("users", {
        name: asString(args.profile.name),
        image: asString(args.profile.image),
        email,
        emailVerificationTime: args.profile.emailVerified ? Date.now() : undefined,
        googleId,
        displayName,
        plan: "free",
        streak: 0,
        bestDaily: 0,
      });
    },
  },
});
