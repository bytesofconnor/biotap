import { formatKm } from "./scoring";

export type AccuracyTier = "direct-hit" | "close" | "warm" | "far";

export type RevealBadge = "Direct Hit" | "Field Pro" | "On the Trail" | "Far Afield";

export type RevealCelebration = "emerald-pulse" | "gold-shimmer" | "none";

export type RevealSfxCue = "direct-hit" | "close" | "warm" | "far";

export type RevealFeedback = {
  tier: AccuracyTier;
  badge: RevealBadge;
  celebration: RevealCelebration;
  distanceCopy: string;
  sfxCue: RevealSfxCue;
};

export function getRevealFeedback(percent: number, distanceKm: number): RevealFeedback {
  const inside = distanceKm <= 0 || percent >= 100;
  const distanceCopy = inside
    ? "Inside native range"
    : `${formatKm(distanceKm)} from nearest native range`;

  if (inside) {
    return {
      tier: "direct-hit",
      badge: "Direct Hit",
      celebration: "emerald-pulse",
      distanceCopy: "Inside native range",
      sfxCue: "direct-hit",
    };
  }

  if (percent >= 80) {
    return {
      tier: "close",
      badge: "Field Pro",
      celebration: "gold-shimmer",
      distanceCopy,
      sfxCue: "close",
    };
  }

  if (percent >= 40) {
    return {
      tier: "warm",
      badge: "On the Trail",
      celebration: "none",
      distanceCopy,
      sfxCue: "warm",
    };
  }

  return {
    tier: "far",
    badge: "Far Afield",
    celebration: "none",
    distanceCopy,
    sfxCue: "far",
  };
}
