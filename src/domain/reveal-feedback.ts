import { directionFromPinToRange } from "./geo";
import { formatKm } from "./scoring";
import type { LngLat, RangeGeoJSON } from "./types";

export type AccuracyTier = "bullseye" | "great" | "close" | "warm" | "far" | "miss";

export type RevealBadge = "Bullseye" | "Very Close" | "Close" | "Warm" | "Far" | "Miss";

export type RevealCelebration = "emerald-pulse" | "gold-shimmer" | "none";

export type RevealSfxCue = "direct-hit" | "close" | "warm" | "far";

export type RevealFeedback = {
  tier: AccuracyTier;
  badge: RevealBadge;
  celebration: RevealCelebration;
  distanceCopy: string;
  directionCopy: string;
  sfxCue: RevealSfxCue;
  pointsClass: string;
  accentClass: string;
  verdict: string;
};

const TIER_STYLE: Record<
  AccuracyTier,
  { badge: RevealBadge; celebration: RevealCelebration; sfxCue: RevealSfxCue; pointsClass: string; accentClass: string; verdict: string }
> = {
  bullseye: {
    badge: "Bullseye",
    celebration: "emerald-pulse",
    sfxCue: "direct-hit",
    pointsClass: "text-[var(--accent-emerald)]",
    accentClass: "reveal-tier-bullseye",
    verdict: "Right inside the native range.",
  },
  great: {
    badge: "Very Close",
    celebration: "gold-shimmer",
    sfxCue: "close",
    pointsClass: "text-[var(--accent-brass)]",
    accentClass: "reveal-tier-great",
    verdict: "A near miss — just off the native range.",
  },
  close: {
    badge: "Close",
    celebration: "none",
    sfxCue: "close",
    pointsClass: "text-[var(--accent-brass)]",
    accentClass: "reveal-tier-close",
    verdict: "Close enough to read the habitat clues.",
  },
  warm: {
    badge: "Warm",
    celebration: "none",
    sfxCue: "warm",
    pointsClass: "text-[#e6c68a]",
    accentClass: "reveal-tier-warm",
    verdict: "Same broad belt, different neighborhood.",
  },
  far: {
    badge: "Far",
    celebration: "none",
    sfxCue: "far",
    pointsClass: "text-[#d9a441]",
    accentClass: "reveal-tier-far",
    verdict: "A long way from the native range.",
  },
  miss: {
    badge: "Miss",
    celebration: "none",
    sfxCue: "far",
    pointsClass: "text-[#c4b09a]",
    accentClass: "reveal-tier-miss",
    verdict: "Outside the scoring range.",
  },
};

export function accuracyTierFor(percent: number, distanceKm: number): AccuracyTier {
  if (distanceKm <= 0 || percent >= 100) return "bullseye";
  if (percent >= 90) return "bullseye";
  if (percent >= 70) return "great";
  if (percent >= 45) return "close";
  if (percent >= 20) return "warm";
  if (percent >= 1) return "far";
  return "miss";
}

export function directionCopyForGuess(
  distanceKm: number,
  percent: number,
  tap?: LngLat | null,
  range?: RangeGeoJSON | null,
): string {
  if (distanceKm <= 0 || percent >= 100) return "inside native range";
  if (!tap || !range) return "from nearest native range";
  const direction = directionFromPinToRange(tap, range);
  return direction ? `range is ${direction}` : "from nearest native range";
}

export function getRevealFeedback(
  percent: number,
  distanceKm: number,
  tap?: LngLat | null,
  range?: RangeGeoJSON | null,
): RevealFeedback {
  const tier = accuracyTierFor(percent, distanceKm);
  const style = TIER_STYLE[tier];
  const inside = distanceKm <= 0 || percent >= 100;
  const directionCopy = directionCopyForGuess(distanceKm, percent, tap, range);
  const distanceCopy = inside
    ? "Inside native range"
    : `${formatKm(distanceKm)} · ${directionCopy}`;

  return {
    tier,
    badge: style.badge,
    celebration: style.celebration,
    distanceCopy,
    directionCopy,
    sfxCue: style.sfxCue,
    pointsClass: style.pointsClass,
    accentClass: style.accentClass,
    verdict: style.verdict,
  };
}
