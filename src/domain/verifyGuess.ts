import { REALM_LOOKUP, SPECIES_BY_ID } from "@/data";
import { haversineKm, isValidLngLat } from "@/domain/geo";
import {
  BASE_MAX,
  DAILY_MULTIPLIERS,
  scoreGuess,
  type ScoreBreakdown,
} from "@/domain/scoring";
import type { LngLat, Species } from "@/domain/types";

export type GuessClaim = {
  points?: number;
  percent?: number;
  distanceKm?: number;
  insideRange?: boolean;
};

export type VerifyGuessInput = {
  speciesId: string;
  lat: number;
  lng: number;
  multiplier?: number;
  usedPhotoHint?: boolean;
  usedDeductionHints?: number;
  claim?: GuessClaim;
};

export type VerifyGuessResult = {
  ok: boolean;
  speciesId: string;
  tap: LngLat | null;
  insideRange: boolean;
  distanceKm: number;
  centroidDistanceKm: number;
  maxPoints: number;
  expected: ScoreBreakdown | null;
  reasons: string[];
};

const DISTANCE_TOLERANCE_KM = 0.75;

function fail(speciesId: string, reasons: string[], tap: LngLat | null = null): VerifyGuessResult {
  return {
    ok: false,
    speciesId,
    tap,
    insideRange: false,
    distanceKm: 0,
    centroidDistanceKm: 0,
    maxPoints: 0,
    expected: null,
    reasons,
  };
}

export function maxPointsForMultiplier(multiplier: number): number {
  return Math.max(0, Math.round(BASE_MAX * multiplier));
}

export function verifyGuess(input: VerifyGuessInput, catalog: Record<string, Species> = SPECIES_BY_ID): VerifyGuessResult {
  const speciesId = input.speciesId.trim();
  if (!speciesId) return fail(input.speciesId, ["missing-species"]);

  const species = catalog[speciesId];
  if (!species) return fail(speciesId, ["unknown-species"]);

  const tap: LngLat = { lat: input.lat, lng: input.lng };
  if (!isValidLngLat(tap)) return fail(speciesId, ["invalid-coordinates"], tap);

  const multiplier = input.multiplier ?? 1;
  if (!Number.isFinite(multiplier) || multiplier <= 0 || multiplier > 3) {
    return fail(speciesId, ["invalid-multiplier"], tap);
  }

  const expected = scoreGuess({
    tap,
    species,
    multiplier,
    usedPhotoHint: Boolean(input.usedPhotoHint),
    usedDeductionHints: input.usedDeductionHints ?? 0,
    realms: REALM_LOOKUP,
  });
  const centroidDistanceKm = haversineKm(tap, species.centroid);
  const maxPoints = maxPointsForMultiplier(multiplier);
  const reasons: string[] = [];

  if (expected.points > maxPoints) {
    reasons.push("score-exceeds-max");
  }

  const claim = input.claim;
  if (claim) {
    if (claim.insideRange !== undefined && claim.insideRange !== expected.insideRange) {
      reasons.push("inside-range-mismatch");
    }
    if (claim.percent !== undefined && claim.percent !== expected.percent) {
      reasons.push("percent-mismatch");
    }
    if (claim.points !== undefined && claim.points !== expected.points) {
      reasons.push("points-mismatch");
    }
    if (
      claim.distanceKm !== undefined &&
      Math.abs(claim.distanceKm - expected.distanceKm) > DISTANCE_TOLERANCE_KM
    ) {
      reasons.push("distance-mismatch");
    }
    if (claim.points !== undefined && claim.points > maxPoints) {
      reasons.push("claimed-score-exceeds-max");
    }
  }

  return {
    ok: reasons.length === 0,
    speciesId,
    tap,
    insideRange: expected.insideRange,
    distanceKm: expected.distanceKm,
    centroidDistanceKm,
    maxPoints,
    expected,
    reasons,
  };
}

export function dailyMultiplierForRound(roundIndex: number): number {
  return DAILY_MULTIPLIERS[roundIndex] ?? 1;
}
