export const HAPTIC_PIN_DROP = [12] as const;
export const HAPTIC_DIRECT_HIT = [18, 40, 28] as const;

export function hapticPatternForReveal(tier: "direct-hit" | "close" | "warm" | "far"): number[] | null {
  if (tier === "direct-hit") return [...HAPTIC_DIRECT_HIT];
  return null;
}
