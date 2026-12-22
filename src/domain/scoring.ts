import { distanceToRangeKm, locateRealm, pointInPolygon } from "./geo";
import type {
  BiogeographicRealm,
  LngLat,
  RangeGeoJSON,
  RoundGuess,
  Species,
} from "./types";

export const BASE_MAX = 100;
export const DEFAULT_DECAY_KM = 1400;
export const MICRO_ENDEMIC_DECAY_KM = 900;
export const REALM_INTUITION_FLOOR = 15;
export const PHOTO_HINT_PENALTY = 15;
export const DAILY_MULTIPLIERS = [1, 1, 2, 3, 3] as const;
export const DAILY_MAX_SCORE = 1000;

export type RealmLookup = Array<{ realm: BiogeographicRealm; range: RangeGeoJSON }>;

export type ScoreInput = {
  tap: LngLat;
  species: Species;
  multiplier: number;
  usedPhotoHint?: boolean;
  realms: RealmLookup;
};

export type ScoreBreakdown = {
  insideRange: boolean;
  distanceKm: number;
  tappedRealm: BiogeographicRealm | null;
  rawBase: number;
  realmFloorApplied: boolean;
  photoHintPenalty: number;
  baseScore: number;
  multiplier: number;
  points: number;
  percent: number;
};

export function decayConstantKm(species: Species): number {
  return species.microEndemic ? MICRO_ENDEMIC_DECAY_KM : DEFAULT_DECAY_KM;
}

export function outsideRangeBase(distanceKm: number, decayKm: number): number {
  if (distanceKm <= 0) return BASE_MAX;
  return Math.round(BASE_MAX * Math.exp(-distanceKm / decayKm));
}

export function scoreGuess(input: ScoreInput): ScoreBreakdown {
  const { tap, species, multiplier, realms } = input;
  const usedPhotoHint = Boolean(input.usedPhotoHint);
  const insideRange = pointInPolygon(tap, species.range);
  const distanceKm = insideRange ? 0 : distanceToRangeKm(tap, species.range);
  const tappedRealm = locateRealm(tap, realms);
  const decayKm = decayConstantKm(species);

  let rawBase = insideRange ? BASE_MAX : outsideRangeBase(distanceKm, decayKm);
  let realmFloorApplied = false;
  if (!insideRange && tappedRealm === species.realm && rawBase < REALM_INTUITION_FLOOR) {
    rawBase = REALM_INTUITION_FLOOR;
    realmFloorApplied = true;
  }

  const photoHintPenalty = usedPhotoHint ? PHOTO_HINT_PENALTY : 0;
  const baseScore = Math.max(0, rawBase - photoHintPenalty);
  const points = Math.round(baseScore * multiplier);
  const percent = Math.round((baseScore / BASE_MAX) * 100);

  return {
    insideRange,
    distanceKm,
    tappedRealm,
    rawBase,
    realmFloorApplied,
    photoHintPenalty,
    baseScore,
    multiplier,
    points,
    percent,
  };
}

export function toRoundGuess(speciesId: string, tap: LngLat, usedPhotoHint: boolean, breakdown: ScoreBreakdown): RoundGuess {
  return {
    speciesId,
    tap,
    usedPhotoHint,
    distanceKm: breakdown.distanceKm,
    insideRange: breakdown.insideRange,
    tappedRealm: breakdown.tappedRealm,
    baseScore: breakdown.baseScore,
    multiplier: breakdown.multiplier,
    points: breakdown.points,
    percent: breakdown.percent,
  };
}

export function totalScore(guesses: RoundGuess[]): number {
  return guesses.reduce((sum, guess) => sum + guess.points, 0);
}

export function perfectCount(guesses: RoundGuess[]): number {
  return guesses.filter((guess) => guess.insideRange && guess.baseScore >= 85).length;
}

export function scoreTone(percent: number): "perfect" | "strong" | "fair" | "miss" {
  if (percent >= 95) return "perfect";
  if (percent >= 70) return "strong";
  if (percent >= 35) return "fair";
  return "miss";
}

export function formatKm(distanceKm: number): string {
  if (distanceKm < 10) return `${distanceKm.toFixed(1)} km`;
  return `${Math.round(distanceKm).toLocaleString("en-US")} km`;
}

export function formatRangeDistance(distanceKm: number): string {
  if (distanceKm <= 0) return "Inside native range · Direct hit";
  return `${formatKm(distanceKm)} from nearest native range`;
}
