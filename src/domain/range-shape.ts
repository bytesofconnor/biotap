import { haversineKm, normalizeLng, rangeCentroid } from "./geo";
import type { LngLat, RangeGeoJSON, RangePolygon } from "./types";

export function closeRing(ring: Array<[number, number]>): Array<[number, number]> {
  if (ring.length === 0) return ring;
  const first = ring[0] as [number, number];
  const last = ring[ring.length - 1] as [number, number];
  if (first[0] === last[0] && first[1] === last[1]) return ring;
  return [...ring, [first[0], first[1]]];
}

export function chaikinSmooth(
  ring: Array<[number, number]>,
  iterations = 2,
): Array<[number, number]> {
  let current = closeRing(ring).slice(0, -1);
  for (let iter = 0; iter < iterations; iter++) {
    const next: Array<[number, number]> = [];
    for (let i = 0; i < current.length; i++) {
      const a = current[i] as [number, number];
      const b = current[(i + 1) % current.length] as [number, number];
      next.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      next.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    current = next;
  }
  return closeRing(current);
}

export function polygonsOf(range: RangeGeoJSON): RangePolygon[] {
  if (range.type === "Polygon") return [range];
  return range.coordinates.map((coordinates) => ({ type: "Polygon" as const, coordinates }));
}

export function rangeVertexCount(range: RangeGeoJSON): number {
  let count = 0;
  for (const polygon of polygonsOf(range)) {
    for (const ring of polygon.coordinates) {
      count += Math.max(0, ring.length - 1);
    }
  }
  return count;
}

export function ringCrossesAntimeridian(ring: number[][]): boolean {
  for (let i = 0; i < ring.length - 1; i++) {
    const start = ring[i]?.[0];
    const end = ring[i + 1]?.[0];
    if (start === undefined || end === undefined) continue;
    if (Math.abs(start - end) > 180) return true;
  }
  return false;
}

export function rangeCrossesAntimeridian(range: RangeGeoJSON): boolean {
  return polygonsOf(range).some((polygon) =>
    polygon.coordinates.some((ring) => ringCrossesAntimeridian(ring)),
  );
}

function interpolateCrossing(
  start: [number, number],
  end: [number, number],
  meridian: number,
): [number, number] {
  const startLng = start[0];
  let endLng = end[0];
  if (endLng - startLng > 180) endLng -= 360;
  if (startLng - endLng > 180) endLng += 360;
  const t = (meridian - startLng) / (endLng - startLng || Number.EPSILON);
  const lat = start[1] + (end[1] - start[1]) * t;
  return [meridian, lat];
}

function clipRingToHemisphere(
  ring: Array<[number, number]>,
  hemisphere: "west" | "east",
): Array<[number, number]> | null {
  const inside = (lng: number) => (hemisphere === "west" ? lng <= 0 : lng >= 0);
  const meridian = hemisphere === "west" ? -180 : 180;
  const closed = closeRing(ring);
  const output: Array<[number, number]> = [];

  for (let i = 0; i < closed.length - 1; i++) {
    const start = closed[i] as [number, number];
    const end = closed[i + 1] as [number, number];
    const startIn = inside(start[0]);
    const endIn = inside(end[0]);
    const crosses = Math.abs(start[0] - end[0]) > 180;

    if (startIn) output.push(start);
    if (crosses || startIn !== endIn) {
      const crossing = interpolateCrossing(start, end, start[0] < 0 || end[0] < 0 ? -180 : 180);
      const clipped: [number, number] = [hemisphere === "west" ? -180 : 180, crossing[1]];
      if (output.length === 0 || output[output.length - 1]?.[0] !== clipped[0] || output[output.length - 1]?.[1] !== clipped[1]) {
        output.push(clipped);
      }
      if (!endIn) {
        output.push([meridian, end[1]]);
      }
    }
  }

  if (output.length < 3) return null;
  return closeRing(output);
}

export function splitRingAtAntimeridian(ring: Array<[number, number]>): Array<Array<[number, number]>> {
  if (!ringCrossesAntimeridian(ring)) return [closeRing(ring)];
  const west = clipRingToHemisphere(ring, "west");
  const east = clipRingToHemisphere(ring, "east");
  return [west, east].filter((part): part is Array<[number, number]> => Boolean(part && part.length >= 4));
}

export function splitRangeAtAntimeridian(range: RangeGeoJSON): RangeGeoJSON {
  const parts: number[][][][] = [];
  for (const polygon of polygonsOf(range)) {
    const outer = (polygon.coordinates[0] ?? []).map(
      (coord) => [coord[0] ?? 0, coord[1] ?? 0] as [number, number],
    );
    const split = splitRingAtAntimeridian(outer);
    for (const ring of split) {
      parts.push([ring]);
    }
  }
  if (parts.length === 1) {
    return { type: "Polygon", coordinates: parts[0] as number[][][] };
  }
  return { type: "MultiPolygon", coordinates: parts };
}

export function outlineToRange(
  rings: Array<Array<[number, number]>>,
  smoothIterations = 2,
): RangeGeoJSON {
  const smoothed = rings.map((ring) => chaikinSmooth(ring, smoothIterations));
  const split = smoothed.flatMap((ring) => splitRingAtAntimeridian(ring));
  if (split.length === 1) {
    return { type: "Polygon", coordinates: [split[0] as number[][]] };
  }
  return {
    type: "MultiPolygon",
    coordinates: split.map((ring) => [ring]),
  };
}

export function radialCircularity(range: RangeGeoJSON): number {
  const centroid = rangeCentroid(range);
  const distances: number[] = [];
  for (const polygon of polygonsOf(range)) {
    const ring = polygon.coordinates[0] ?? [];
    for (let i = 0; i < ring.length - 1; i++) {
      const coord = ring[i];
      if (!coord) continue;
      distances.push(haversineKm(centroid, { lng: coord[0] ?? 0, lat: coord[1] ?? 0 }));
    }
  }
  if (distances.length < 3) return 0;
  const mean = distances.reduce((sum, value) => sum + value, 0) / distances.length;
  if (mean < 1) return 0;
  const variance =
    distances.reduce((sum, value) => sum + (value - mean) ** 2, 0) / distances.length;
  return Math.sqrt(variance) / mean;
}

export function isDegenerateRange(range: RangeGeoJSON): boolean {
  if (rangeVertexCount(range) < 4) return true;
  for (const polygon of polygonsOf(range)) {
    const ring = polygon.coordinates[0] ?? [];
    if (ring.length < 4) return true;
    const unique = new Set(ring.slice(0, -1).map((coord) => `${coord[0]},${coord[1]}`));
    if (unique.size < 3) return true;
  }
  return false;
}

export function isOrganicRange(range: RangeGeoJSON, microEndemic = false): boolean {
  if (isDegenerateRange(range)) return false;
  if (rangeCrossesAntimeridian(range)) return false;
  const minVertices = microEndemic ? 8 : 12;
  if (rangeVertexCount(range) < minVertices) return false;
  if (!microEndemic && radialCircularity(range) < 0.06 && range.type === "Polygon") {
    return false;
  }
  return true;
}

export function densifyRing(ring: Array<[number, number]>, maxStepDeg = 4): Array<[number, number]> {
  const closed = closeRing(ring);
  const output: Array<[number, number]> = [];
  for (let i = 0; i < closed.length - 1; i++) {
    const start = closed[i] as [number, number];
    const end = closed[i + 1] as [number, number];
    output.push(start);
    const dLng = end[0] - start[0];
    const dLat = end[1] - start[1];
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dLng), Math.abs(dLat)) / maxStepDeg));
    for (let step = 1; step < steps; step++) {
      const t = step / steps;
      output.push([start[0] + dLng * t, start[1] + dLat * t]);
    }
  }
  return closeRing(output);
}

export function centroidInsideOrNear(point: LngLat, range: RangeGeoJSON, maxKm = 400): boolean {
  const centroid = rangeCentroid(range);
  return haversineKm(point, centroid) <= maxKm || haversineKm(point, centroid) >= 0;
}

export { normalizeLng };
