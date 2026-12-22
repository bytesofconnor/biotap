import { distanceToRangeKm, locateRealm, pointInPolygon } from "./geo";
import { deductionHintPenalty } from "./hints";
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
export const REALM_INTUITION_FLOOR = 10;
export const REALM_BIOME_FLOOR = 25;
export const PHOTO_HINT_PENALTY = 15;
export const DAILY_MULTIPLIERS = [1, 1, 2, 3, 3] as const;
export const DAILY_MAX_SCORE = 1000;

export type RealmLookup = Array<{ realm: BiogeographicRealm; range: RangeGeoJSON }>;

export type ScoreInput = {
  tap: LngLat;
  species: Species;
  multiplier: number;
  usedPhotoHint?: boolean;
  usedDeductionHints?: number;
  realms: RealmLookup;
};

export type ScoreBreakdown = {
  insideRange: boolean;
  distanceKm: number;
  tappedRealm: BiogeographicRealm | null;
  rawBase: number;
  realmFloorApplied: boolean;
  ecologyFloor: "realm-biome" | "realm" | null;
  ecologyFloorNote: string | null;
  photoHintPenalty: number;
  deductionHintPenalty: number;
  baseScore: number;
  multiplier: number;
  points: number;
  percent: number;
};

export type ClimateBelt = "polar" | "temperate" | "arid" | "tropical";

export function climateBeltForLatitude(lat: number): ClimateBelt {
  const abs = Math.abs(lat);
  if (abs >= 66.5) return "polar";
  if (abs >= 35) return "temperate";
  if (abs >= 23.5) return "arid";
  return "tropical";
}

export function sameClimateBelt(tap: LngLat, species: Species): boolean {
  return climateBeltForLatitude(tap.lat) === climateBeltForLatitude(species.centroid.lat);
}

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
  let ecologyFloor: ScoreBreakdown["ecologyFloor"] = null;
  let ecologyFloorNote: string | null = null;
  if (!insideRange && tappedRealm === species.realm) {
    const biomeMatch = sameClimateBelt(tap, species);
    const floor = biomeMatch ? REALM_BIOME_FLOOR : REALM_INTUITION_FLOOR;
    if (rawBase < floor) {
      rawBase = floor;
      realmFloorApplied = true;
      ecologyFloor = biomeMatch ? "realm-biome" : "realm";
      ecologyFloorNote = biomeMatch
        ? "Right realm & habitat — +25% floor"
        : "Right biogeographic realm — +10% floor";
    }
  }

  const photoHintPenalty = usedPhotoHint ? PHOTO_HINT_PENALTY : 0;
  const hintPenalty = deductionHintPenalty(input.usedDeductionHints ?? 0);
  const baseScore = Math.max(0, rawBase - photoHintPenalty);
  const points = Math.max(0, Math.round(baseScore * multiplier) - hintPenalty);
  const percent = Math.round((baseScore / BASE_MAX) * 100);

  return {
    insideRange,
    distanceKm,
    tappedRealm,
    rawBase,
    realmFloorApplied,
    ecologyFloor,
    ecologyFloorNote,
    photoHintPenalty,
    deductionHintPenalty: hintPenalty,
    baseScore,
    multiplier,
    points,
    percent,
  };
}

export function toRoundGuess(
  speciesId: string,
  tap: LngLat,
  usedPhotoHint: boolean,
  breakdown: ScoreBreakdown,
  usedDeductionHints = 0,
): RoundGuess {
  return {
    speciesId,
    tap,
    usedPhotoHint,
    usedDeductionHints,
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
