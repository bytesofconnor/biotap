export type DistanceTier = "PINPOINT" | "CLOSE" | "NEAR" | "FAR";

export const PINPOINT_KM = 250;
export const CLOSE_KM = 800;
export const NEAR_KM = 2500;

export function distanceTier(distanceKm: number, insideRange = false): DistanceTier {
  if (insideRange || distanceKm <= PINPOINT_KM) return "PINPOINT";
  if (distanceKm <= CLOSE_KM) return "CLOSE";
  if (distanceKm <= NEAR_KM) return "NEAR";
  return "FAR";
}

export function shareDotForDistance(distanceKm: number, insideRange = false): string {
  const tier = distanceTier(distanceKm, insideRange);
  if (tier === "PINPOINT") return "🟢";
  if (tier === "CLOSE") return "🟡";
  if (tier === "NEAR") return "🟠";
  return "⬛";
}

export function formatShareKm(distanceKm: number): string {
  const km = Number.isFinite(distanceKm) ? Math.max(0, distanceKm) : 0;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km).toLocaleString("en-US")} km`;
}

export function distanceTierColor(tier: DistanceTier): string {
  if (tier === "PINPOINT") return "#4CD68A";
  if (tier === "CLOSE") return "#E5B35C";
  if (tier === "NEAR") return "#D08A5A";
  return "#8FA696";
}
