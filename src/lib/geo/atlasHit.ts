export const ATLAS_HIT_SLOP_PX = 22;

export type ScreenPoint = {
  x: number;
  y: number;
};

export type AtlasHitCandidate = {
  id: string;
  x: number;
  y: number;
};

export type AtlasTapResolution =
  | { kind: "none" }
  | { kind: "species"; id: string }
  | { kind: "cluster"; ids: string[] };

export function atlasHitDistance(a: ScreenPoint, b: ScreenPoint): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function atlasHitsNearTap(
  candidates: AtlasHitCandidate[],
  tap: ScreenPoint,
  slopPx = ATLAS_HIT_SLOP_PX,
): AtlasHitCandidate[] {
  return candidates
    .map((candidate) => ({ candidate, distance: atlasHitDistance(candidate, tap) }))
    .filter((row) => row.distance <= slopPx)
    .sort((a, b) => a.distance - b.distance || a.candidate.id.localeCompare(b.candidate.id))
    .map((row) => row.candidate);
}

export function resolveAtlasTap(
  candidates: AtlasHitCandidate[],
  tap: ScreenPoint,
  slopPx = ATLAS_HIT_SLOP_PX,
): AtlasTapResolution {
  const hits = atlasHitsNearTap(candidates, tap, slopPx);
  if (hits.length === 0) return { kind: "none" };
  if (hits.length === 1) return { kind: "species", id: hits[0]!.id };
  return { kind: "cluster", ids: hits.map((hit) => hit.id) };
}
