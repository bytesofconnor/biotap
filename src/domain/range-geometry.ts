import { polygonsOf, closeRing } from "./range-shape";
import type { RangeGeoJSON } from "./types";

type Point = [number, number];

const EPS = 1e-9;

export function ringArea(ring: number[][]): number {
  const closed = closeRing(ring.map((coord) => [coord[0] ?? 0, coord[1] ?? 0]));
  let area = 0;
  for (let i = 0; i < closed.length - 1; i++) {
    const a = closed[i] as Point;
    const b = closed[i + 1] as Point;
    area += a[0] * b[1] - b[0] * a[1];
  }
  return area / 2;
}

function orient(a: Point, b: Point, c: Point): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function onSegment(a: Point, b: Point, c: Point): boolean {
  return (
    Math.min(a[0], b[0]) - EPS <= c[0] &&
    c[0] <= Math.max(a[0], b[0]) + EPS &&
    Math.min(a[1], b[1]) - EPS <= c[1] &&
    c[1] <= Math.max(a[1], b[1]) + EPS
  );
}

export function segmentsIntersect(a: Point, b: Point, c: Point, d: Point): boolean {
  const o1 = orient(a, b, c);
  const o2 = orient(a, b, d);
  const o3 = orient(c, d, a);
  const o4 = orient(c, d, b);

  if (Math.abs(o1) <= EPS && onSegment(a, b, c)) return true;
  if (Math.abs(o2) <= EPS && onSegment(a, b, d)) return true;
  if (Math.abs(o3) <= EPS && onSegment(c, d, a)) return true;
  if (Math.abs(o4) <= EPS && onSegment(c, d, b)) return true;
  return o1 > 0 !== o2 > 0 && o3 > 0 !== o4 > 0;
}

function openRing(ring: number[][]): Point[] {
  const closed = closeRing(ring.map((coord) => [coord[0] ?? 0, coord[1] ?? 0]));
  const points = closed.slice(0, -1) as Point[];
  const unique: Point[] = [];
  for (const point of points) {
    const prev = unique[unique.length - 1];
    if (!prev || prev[0] !== point[0] || prev[1] !== point[1]) unique.push(point);
  }
  if (unique.length > 1) {
    const first = unique[0] as Point;
    const last = unique[unique.length - 1] as Point;
    if (first[0] === last[0] && first[1] === last[1]) unique.pop();
  }
  return unique;
}

function adjacent(i: number, j: number, count: number): boolean {
  return Math.abs(i - j) <= 1 || (i === 0 && j === count - 1) || (j === 0 && i === count - 1);
}

export function ringSelfIntersects(ring: number[][]): boolean {
  const points = openRing(ring);
  const count = points.length;
  if (count < 4) return false;
  for (let i = 0; i < count; i++) {
    const a = points[i] as Point;
    const b = points[(i + 1) % count] as Point;
    for (let j = i + 1; j < count; j++) {
      if (adjacent(i, j, count)) continue;
      const c = points[j] as Point;
      const d = points[(j + 1) % count] as Point;
      if (segmentsIntersect(a, b, c, d)) return true;
    }
  }
  return false;
}

function intersectionPoint(a: Point, b: Point, c: Point, d: Point): Point | null {
  const den = (a[0] - b[0]) * (c[1] - d[1]) - (a[1] - b[1]) * (c[0] - d[0]);
  if (Math.abs(den) <= EPS) return null;
  const t = ((a[0] - c[0]) * (c[1] - d[1]) - (a[1] - c[1]) * (c[0] - d[0])) / den;
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
}

function findCrossing(points: Point[]): { i: number; j: number; point: Point } | null {
  const count = points.length;
  for (let i = 0; i < count; i++) {
    const a = points[i] as Point;
    const b = points[(i + 1) % count] as Point;
    for (let j = i + 1; j < count; j++) {
      if (adjacent(i, j, count)) continue;
      const c = points[j] as Point;
      const d = points[(j + 1) % count] as Point;
      if (!segmentsIntersect(a, b, c, d)) continue;
      const point = intersectionPoint(a, b, c, d);
      if (!point) continue;
      return { i, j, point };
    }
  }
  return null;
}

function loopArea(points: Point[]): number {
  return Math.abs(ringArea(closeRing(points)));
}

function crossingCount(points: Point[]): number {
  const count = points.length;
  let crossings = 0;
  for (let i = 0; i < count; i++) {
    const a = points[i] as Point;
    const b = points[(i + 1) % count] as Point;
    for (let j = i + 1; j < count; j++) {
      if (adjacent(i, j, count)) continue;
      const c = points[j] as Point;
      const d = points[(j + 1) % count] as Point;
      if (segmentsIntersect(a, b, c, d)) crossings += 1;
    }
  }
  return crossings;
}

function reverseBetween(points: Point[], start: number, end: number): Point[] {
  const next = points.slice();
  let lo = start;
  let hi = end;
  while (lo < hi) {
    const swap = next[lo] as Point;
    next[lo] = next[hi] as Point;
    next[hi] = swap;
    lo += 1;
    hi -= 1;
  }
  return next;
}

function dropSmallerLoop(points: Point[], crossing: { i: number; j: number; point: Point }): Point[] {
  const { i, j, point } = crossing;
  const first: Point[] = [point];
  for (let k = i + 1; k <= j; k++) first.push(points[k] as Point);
  first.push(point);
  const second: Point[] = [point];
  for (let k = j + 1; k < points.length; k++) second.push(points[k] as Point);
  for (let k = 0; k <= i; k++) second.push(points[k] as Point);
  second.push(point);
  const kept = loopArea(first) >= loopArea(second) ? first : second;
  return openRing(kept);
}

export function repairRing(ring: number[][]): Array<[number, number]> {
  let points = openRing(ring);
  for (let guard = 0; guard < 32; guard++) {
    const crossing = findCrossing(points);
    if (!crossing) return closeRing(points);

    // 2-opt untwist keeps both lobes of a traced bay, such as Hudson Bay,
    // instead of discarding the smaller loop and shrinking the native range.
    const untwisted = reverseBetween(points, crossing.i + 1, crossing.j);
    if (untwisted.length >= 3 && crossingCount(untwisted) < crossingCount(points)) {
      points = untwisted;
      continue;
    }

    points = dropSmallerLoop(points, crossing);
    if (points.length < 3) return closeRing(openRing(ring));
  }
  return closeRing(points);
}

export function repairRange(range: RangeGeoJSON): RangeGeoJSON {
  const repaired = polygonsOf(range).map((polygon) =>
    polygon.coordinates.map((ring) => repairRing(ring)),
  );
  if (repaired.length === 1) {
    return { type: "Polygon", coordinates: repaired[0] as number[][][] };
  }
  return { type: "MultiPolygon", coordinates: repaired };
}

export type RangeGeometryIssue = {
  polygonIndex: number;
  ringIndex: number;
  reason: string;
};

export function rangeGeometryIssues(range: RangeGeoJSON): RangeGeometryIssue[] {
  const issues: RangeGeometryIssue[] = [];
  const polygons = polygonsOf(range);
  if (polygons.length === 0) {
    issues.push({ polygonIndex: 0, ringIndex: 0, reason: "range has no polygons" });
    return issues;
  }

  polygons.forEach((polygon, polygonIndex) => {
    if (polygon.coordinates.length === 0) {
      issues.push({ polygonIndex, ringIndex: 0, reason: "polygon has no rings" });
      return;
    }
    polygon.coordinates.forEach((ring, ringIndex) => {
      if (ring.length < 4) {
        issues.push({ polygonIndex, ringIndex, reason: "ring has fewer than 4 positions" });
        return;
      }
      const first = ring[0];
      const last = ring[ring.length - 1];
      if (!first || !last || first[0] !== last[0] || first[1] !== last[1]) {
        issues.push({ polygonIndex, ringIndex, reason: "ring is not closed" });
      }
      for (let i = 0; i < ring.length; i++) {
        const coord = ring[i];
        const lng = coord?.[0];
        const lat = coord?.[1];
        if (
          lng === undefined ||
          lat === undefined ||
          !Number.isFinite(lng) ||
          !Number.isFinite(lat) ||
          lng < -180 ||
          lng > 180 ||
          lat < -90 ||
          lat > 90
        ) {
          issues.push({ polygonIndex, ringIndex, reason: "coordinate is outside valid lat/lng bounds" });
          break;
        }
        const next = ring[i + 1];
        if (next && Math.abs((next[0] ?? 0) - lng) > 180) {
          issues.push({ polygonIndex, ringIndex, reason: "ring jumps across the antimeridian" });
          break;
        }
      }
      if (Math.abs(ringArea(ring)) < 1e-6) {
        issues.push({ polygonIndex, ringIndex, reason: "ring has zero area" });
      }
      if (ringSelfIntersects(ring)) {
        issues.push({ polygonIndex, ringIndex, reason: "ring self-intersects" });
      }
    });
  });

  return issues;
}

export function isCleanRangeGeometry(range: RangeGeoJSON): boolean {
  return rangeGeometryIssues(range).length === 0;
}
