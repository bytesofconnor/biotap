/**
 * Dormant billing seam for a future Suite unlock.
 * While SUITE_BILLING_ENABLED is false, every path tier is free.
 */
export const SUITE_BILLING_ENABLED = false;

export type AccessTier = "free" | "suite";

/** All Learning Paths content ships on the free tier today. */
export const accessTier: AccessTier = "free";

export function canAccess(feature: string = "paths"): boolean {
  void feature;
  if (!SUITE_BILLING_ENABLED) return true;
  return accessTier === "suite";
}
