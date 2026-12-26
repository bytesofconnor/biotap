import { v } from "convex/values";
import {
  SPECIES_STATS_BATCH_CAP,
  applySpeciesGuess,
  emptySpeciesStats,
  instinctFromWhyHere,
  summarizeSpeciesStats,
  type SpeciesGuessSample,
} from "../src/domain/speciesStats";
import { query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";

const SPECIES_ID_MAX = 80;
const SPECIES_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const statsValidator = v.object({
  speciesId: v.string(),
  timesGuessed: v.number(),
  avgDistanceKm: v.union(v.number(), v.null()),
  exactRate: v.union(v.number(), v.null()),
  instinctRate: v.union(v.number(), v.null()),
  ready: v.boolean(),
});

function cleanSpeciesId(speciesId: string): string | null {
  const cleaned = speciesId.trim();
  if (cleaned.length < 1 || cleaned.length > SPECIES_ID_MAX || !SPECIES_ID_PATTERN.test(cleaned)) {
    return null;
  }
  return cleaned;
}

function emptyPublicStats(speciesId: string) {
  return {
    speciesId,
    timesGuessed: 0,
    avgDistanceKm: null,
    exactRate: null,
    instinctRate: null,
    ready: false,
  };
}

function toPublicStats(speciesId: string, row: {
  timesGuessed: number;
  totalDistanceKm: number;
  exactCount: number;
  instinctAsked: number;
  instinctCorrect: number;
} | null) {
  const summary = summarizeSpeciesStats(
    row
      ? {
          speciesId,
          timesGuessed: row.timesGuessed,
          totalDistanceKm: row.totalDistanceKm,
          exactCount: row.exactCount,
          instinctAsked: row.instinctAsked,
          instinctCorrect: row.instinctCorrect,
        }
      : null,
  );
  if (!summary) {
    return {
      ...emptyPublicStats(speciesId),
      timesGuessed: row?.timesGuessed ?? 0,
    };
  }
  return {
    speciesId,
    timesGuessed: summary.timesGuessed,
    avgDistanceKm: summary.avgDistanceKm,
    exactRate: summary.exactRate,
    instinctRate: summary.instinctRate,
    ready: true,
  };
}

export async function recordSpeciesGuesses(
  ctx: MutationCtx,
  guesses: Array<{
    speciesId?: string;
    distanceKm: number;
    points?: number;
    percent?: number;
    instinctCorrect?: boolean;
    whyHereOutcome?: string;
  }>,
  updatedAt: string,
): Promise<void> {
  for (const guess of guesses) {
    const speciesId = guess.speciesId ? cleanSpeciesId(guess.speciesId) : null;
    if (!speciesId) continue;
    const instinct =
      typeof guess.instinctCorrect === "boolean"
        ? { instinctAsked: true, instinctCorrect: guess.instinctCorrect }
        : instinctFromWhyHere(guess.whyHereOutcome);
    const sample: SpeciesGuessSample = {
      speciesId,
      distanceKm: guess.distanceKm,
      points: guess.points,
      percent: guess.percent,
      instinctAsked: instinct.instinctAsked,
      instinctCorrect: instinct.instinctCorrect,
    };
    const existing = await ctx.db
      .query("speciesStats")
      .withIndex("by_speciesId", (q) => q.eq("speciesId", speciesId))
      .unique();
    const next = applySpeciesGuess(
      existing
        ? {
            speciesId,
            timesGuessed: existing.timesGuessed,
            totalDistanceKm: existing.totalDistanceKm,
            exactCount: existing.exactCount,
            instinctAsked: existing.instinctAsked,
            instinctCorrect: existing.instinctCorrect,
          }
        : emptySpeciesStats(speciesId),
      sample,
    );
    if (existing) {
      await ctx.db.patch("speciesStats", existing._id, {
        timesGuessed: next.timesGuessed,
        totalDistanceKm: next.totalDistanceKm,
        exactCount: next.exactCount,
        instinctAsked: next.instinctAsked,
        instinctCorrect: next.instinctCorrect,
        updatedAt,
      });
    } else {
      await ctx.db.insert("speciesStats", { ...next, updatedAt });
    }
  }
}

export const getSpeciesStats = query({
  args: {
    speciesId: v.optional(v.string()),
    speciesIds: v.optional(v.array(v.string())),
  },
  returns: v.object({
    live: v.boolean(),
    stats: v.array(statsValidator),
  }),
  handler: async (ctx, args) => {
    const requested = [
      ...(args.speciesId ? [args.speciesId] : []),
      ...(args.speciesIds ?? []),
    ]
      .map((id) => cleanSpeciesId(id))
      .filter((id): id is string => Boolean(id));
    const unique: string[] = [];
    for (const id of requested) {
      if (!unique.includes(id)) unique.push(id);
      if (unique.length >= SPECIES_STATS_BATCH_CAP) break;
    }
    const stats = [];
    for (const speciesId of unique) {
      const row = await ctx.db
        .query("speciesStats")
        .withIndex("by_speciesId", (q) => q.eq("speciesId", speciesId))
        .unique();
      stats.push(toPublicStats(speciesId, row));
    }
    return { live: true, stats };
  },
});
