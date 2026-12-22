import { haversineKm, interpolateGeodesic } from "@/domain/geo";
import type { LngLat } from "@/domain/types";
import type { DeviceTier } from "@/lib/globeQuality";

export const ARC_POINTS = 64;
export const ARC_DURATION_MS = 450;
export const ARC_DURATION_LOW_MS = 240;

export function easeOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - (1 - clamped) ** 3;
}

export function arcDurationFor(opts: { reducedMotion: boolean; tier: DeviceTier }): number {
  if (opts.reducedMotion) return 0;
  if (opts.tier === "low") return ARC_DURATION_LOW_MS;
  return ARC_DURATION_MS;
}

function unwrapLng(lng: number, previous: number): number {
  let next = lng;
  while (next - previous > 180) next -= 360;
  while (previous - next > 180) next += 360;
  return next;
}

function unwrapped(coords: LngLat[]): LngLat[] {
  if (coords.length === 0) return [];
  const output = [{ ...coords[0]! }];
  for (let i = 1; i < coords.length; i++) {
    const prev = output[i - 1]!;
    const point = coords[i]!;
    output.push({ lng: unwrapLng(point.lng, prev.lng), lat: point.lat });
  }
  return output;
}

function cumulativeLengths(coords: LngLat[]): number[] {
  const lengths = [0];
  for (let i = 1; i < coords.length; i++) {
    lengths.push((lengths[i - 1] ?? 0) + haversineKm(coords[i - 1]!, coords[i]!));
  }
  return lengths;
}

export function sliceArcByProgress(coords: LngLat[], progress: number): LngLat[] {
  if (coords.length === 0) return [];
  if (progress >= 1) return coords;
  const p = Math.min(1, Math.max(0, progress));
  const path = unwrapped(coords);
  if (p <= 0) {
    const start = path[0]!;
    return [start, start];
  }
  const lengths = cumulativeLengths(path);
  const total = lengths[lengths.length - 1] ?? 0;
  if (total <= 0) return coords;
  const target = p * total;
  const sliced: LngLat[] = [path[0]!];
  for (let i = 1; i < path.length; i++) {
    const prevLen = lengths[i - 1] ?? 0;
    const nextLen = lengths[i] ?? 0;
    if (nextLen < target) {
      sliced.push(path[i]!);
      continue;
    }
    const span = nextLen - prevLen || 1;
    const t = (target - prevLen) / span;
    sliced.push(interpolateGeodesic(path[i - 1]!, path[i]!, t));
    break;
  }
  return sliced;
}
