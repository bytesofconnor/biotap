import type { BiogeographicRealm, LngLat, RangeGeoJSON, RangeMultiPolygon, RangePolygon } from "./types";

const EARTH_RADIUS_KM = 6371.0088;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function toRadians(degrees: number): number {
  return degrees * DEG_TO_RAD;
}

export function toDegrees(radians: number): number {
  return radians * RAD_TO_DEG;
}

export function normalizeLng(lng: number): number {
  const wrapped = ((((lng + 180) % 360) + 360) % 360) - 180;
  return wrapped === -180 ? 180 : wrapped;
}

export function clampLat(lat: number): number {
  return Math.max(-90, Math.min(90, lat));
}

export function haversineKm(a: LngLat, b: LngLat): number {
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);
  const dLat = lat2 - lat1;
  const dLng = toRadians(normalizeLng(b.lng - a.lng));
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

function ringContains(lng: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersects =
      yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + Number.EPSILON) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

function polygonContains(lng: number, lat: number, polygon: RangePolygon): boolean {
  const [outer, ...holes] = polygon.coordinates;
  if (!outer || !ringContains(lng, lat, outer)) return false;
  return holes.every((hole) => !ringContains(lng, lat, hole));
}

export function pointInPolygon(point: LngLat, range: RangeGeoJSON): boolean {
  const lng = normalizeLng(point.lng);
  const lat = clampLat(point.lat);
  if (range.type === "Polygon") {
    return polygonContains(lng, lat, range);
  }
  return range.coordinates.some((coords) =>
    polygonContains(lng, lat, { type: "Polygon", coordinates: coords }),
  );
}

function polygonsOf(range: RangeGeoJSON): RangePolygon[] {
  if (range.type === "Polygon") return [range];
  return range.coordinates.map((coordinates) => ({ type: "Polygon" as const, coordinates }));
}

function destinationPoint(origin: LngLat, bearingDeg: number, distanceKm: number): LngLat {
  const angular = distanceKm / EARTH_RADIUS_KM;
  const bearing = toRadians(bearingDeg);
  const lat1 = toRadians(origin.lat);
  const lng1 = toRadians(origin.lng);
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angular) + Math.cos(lat1) * Math.sin(angular) * Math.cos(bearing),
  );
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angular) * Math.cos(lat1),
      Math.cos(angular) - Math.sin(lat1) * Math.sin(lat2),
    );
  return { lat: toDegrees(lat2), lng: normalizeLng(toDegrees(lng2)) };
}

function initialBearing(a: LngLat, b: LngLat): number {
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);
  const dLng = toRadians(normalizeLng(b.lng - a.lng));
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDegrees(Math.atan2(y, x)) + 360) % 360;
}

export function interpolateGeodesic(a: LngLat, b: LngLat, t: number): LngLat {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped === 0) return { ...a };
  if (clamped === 1) return { ...b };
  const lat1 = toRadians(a.lat);
  const lng1 = toRadians(a.lng);
  const lat2 = toRadians(b.lat);
  const lng2 = toRadians(b.lng);
  const d = 2 * Math.asin(
    Math.min(
      1,
      Math.sqrt(
        Math.sin((lat2 - lat1) / 2) ** 2 +
          Math.cos(lat1) * Math.cos(lat2) * Math.sin((lng2 - lng1) / 2) ** 2,
      ),
    ),
  );
  if (d < 1e-12) return { ...a };
  const A = Math.sin((1 - clamped) * d) / Math.sin(d);
  const B = Math.sin(clamped * d) / Math.sin(d);
  const x = A * Math.cos(lat1) * Math.cos(lng1) + B * Math.cos(lat2) * Math.cos(lng2);
  const y = A * Math.cos(lat1) * Math.sin(lng1) + B * Math.cos(lat2) * Math.sin(lng2);
  const z = A * Math.sin(lat1) + B * Math.sin(lat2);
  return {
    lat: toDegrees(Math.atan2(z, Math.sqrt(x * x + y * y))),
    lng: normalizeLng(toDegrees(Math.atan2(y, x))),
  };
}

export function geodesicArcPoints(a: LngLat, b: LngLat, samples = 64): LngLat[] {
  const count = Math.max(2, samples);
  const points: LngLat[] = [];
  for (let i = 0; i < count; i++) {
    points.push(interpolateGeodesic(a, b, i / (count - 1)));
  }
  return points;
}

function normalizedTap(point: LngLat): LngLat {
  return { lng: normalizeLng(point.lng), lat: clampLat(point.lat) };
}

function ringVertex(coord: number[] | undefined): LngLat | null {
  const lng = coord?.[0];
  const lat = coord?.[1];
  if (lng === undefined || lat === undefined || !Number.isFinite(lng) || !Number.isFinite(lat)) {
    return null;
  }
  // GeoJSON positions are [longitude, latitude], matching MapLibre rendering.
  return { lng: normalizeLng(lng), lat: clampLat(lat) };
}

function closestPointOnSegment(point: LngLat, start: LngLat, end: LngLat): LngLat {
  if (haversineKm(start, end) < 0.05) return { ...start };
  let lo = 0;
  let hi = 1;
  for (let step = 0; step < 18; step++) {
    const m1 = lo + (hi - lo) / 3;
    const m2 = hi - (hi - lo) / 3;
    const d1 = haversineKm(point, interpolateGeodesic(start, end, m1));
    const d2 = haversineKm(point, interpolateGeodesic(start, end, m2));
    if (d1 < d2) hi = m2;
    else lo = m1;
  }
  const candidates = [
    start,
    end,
    interpolateGeodesic(start, end, (lo + hi) / 2),
  ];
  let best = candidates[0] as LngLat;
  let bestDistance = haversineKm(point, best);
  for (const candidate of candidates.slice(1)) {
    const distance = haversineKm(point, candidate);
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  }
  return best;
}

function nearestEdgeOnRange(point: LngLat, range: RangeGeoJSON): { point: LngLat; distanceKm: number } {
  const tap = normalizedTap(point);
  let bestPoint = tap;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const polygon of polygonsOf(range)) {
    for (const ring of polygon.coordinates) {
      if (ring.length < 2) continue;
      const lastIndex = ring.length - 1;
      const closed =
        ring[0]?.[0] === ring[lastIndex]?.[0] && ring[0]?.[1] === ring[lastIndex]?.[1];
      const segmentCount = closed ? lastIndex : ring.length;
      for (let i = 0; i < segmentCount; i++) {
        const start = ringVertex(ring[i]);
        const end = ringVertex(ring[(i + 1) % ring.length]);
        if (!start || !end) continue;
        const candidate = closestPointOnSegment(tap, start, end);
        const distance = haversineKm(tap, candidate);
        if (distance < bestDistance) {
          bestDistance = distance;
          bestPoint = candidate;
        }
      }
    }
  }

  return {
    point: bestPoint,
    distanceKm: Number.isFinite(bestDistance) ? bestDistance : 0,
  };
}

export function distanceToRangeKm(point: LngLat, range: RangeGeoJSON): number {
  const tap = normalizedTap(point);
  if (pointInPolygon(tap, range)) return 0;
  return nearestEdgeOnRange(tap, range).distanceKm;
}

export function nearestPointOnRange(point: LngLat, range: RangeGeoJSON): LngLat {
  const tap = normalizedTap(point);
  if (pointInPolygon(tap, range)) return tap;
  return nearestEdgeOnRange(tap, range).point;
}

export function nearestRangePoint(point: LngLat, range: RangeGeoJSON): LngLat {
  return nearestPointOnRange(point, range);
}

const COMPASS_POINTS = [
  "north",
  "northeast",
  "east",
  "southeast",
  "south",
  "southwest",
  "west",
  "northwest",
] as const;

export type CompassDirection = (typeof COMPASS_POINTS)[number];

/** Initial great-circle bearing from `from` to `to`, degrees clockwise from north. */
export function initialBearingDeg(from: LngLat, to: LngLat): number {
  const lat1 = toRadians(from.lat);
  const lat2 = toRadians(to.lat);
  const dLng = toRadians(normalizeLng(to.lng - from.lng));
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDegrees(Math.atan2(y, x)) + 360) % 360;
}

export function compassDirection(bearingDeg: number): CompassDirection {
  const index = Math.round((((bearingDeg % 360) + 360) % 360) / 45) % 8;
  return COMPASS_POINTS[index]!;
}

/** Direction of the native range as seen from the player's pin. */
export function directionFromPinToRange(pin: LngLat, range: RangeGeoJSON): CompassDirection | null {
  if (pointInPolygon(normalizedTap(pin), range)) return null;
  const nearest = nearestPointOnRange(pin, range);
  if (haversineKm(pin, nearest) < 0.05) return null;
  return compassDirection(initialBearingDeg(pin, nearest));
}

export function rangeCentroid(range: RangeGeoJSON): LngLat {
  let x = 0;
  let y = 0;
  let z = 0;
  let count = 0;
  for (const polygon of polygonsOf(range)) {
    const ring = polygon.coordinates[0] ?? [];
    for (const coord of ring) {
      const lng = toRadians(coord[0]);
      const lat = toRadians(coord[1]);
      x += Math.cos(lat) * Math.cos(lng);
      y += Math.cos(lat) * Math.sin(lng);
      z += Math.sin(lat);
      count += 1;
    }
  }
  if (count === 0) return { lng: 0, lat: 0 };
  x /= count;
  y /= count;
  z /= count;
  return {
    lng: normalizeLng(toDegrees(Math.atan2(y, x))),
    lat: toDegrees(Math.atan2(z, Math.sqrt(x * x + y * y))),
  };
}

export function boundsOfPoints(points: LngLat[]): { west: number; south: number; east: number; north: number } {
  let west = 180;
  let east = -180;
  let south = 90;
  let north = -90;
  for (const point of points) {
    west = Math.min(west, point.lng);
    east = Math.max(east, point.lng);
    south = Math.min(south, point.lat);
    north = Math.max(north, point.lat);
  }
  return { west, south, east, north };
}

export function rangeBounds(range: RangeGeoJSON): {
  west: number;
  south: number;
  east: number;
  north: number;
} {
  const points: LngLat[] = [];
  for (const polygon of polygonsOf(range)) {
    for (const ring of polygon.coordinates) {
      for (const coord of ring) {
        points.push({ lng: coord[0], lat: coord[1] });
      }
    }
  }
  return boundsOfPoints(points);
}

export function isValidLngLat(point: LngLat): boolean {
  return (
    Number.isFinite(point.lng) &&
    Number.isFinite(point.lat) &&
    point.lng >= -180 &&
    point.lng <= 180 &&
    point.lat >= -90 &&
    point.lat <= 90
  );
}

export function ringIsClosed(ring: number[][]): boolean {
  if (ring.length < 4) return false;
  const first = ring[0];
  const last = ring[ring.length - 1];
  return first[0] === last[0] && first[1] === last[1];
}

export function isValidRange(range: RangeGeoJSON): boolean {
  const polygons = range.type === "Polygon" ? [range.coordinates] : range.coordinates;
  if (polygons.length === 0) return false;
  return polygons.every((polygon) => {
    if (polygon.length === 0) return false;
    return polygon.every(
      (ring) =>
        ringIsClosed(ring) &&
        ring.every(
          (coord) =>
            coord.length >= 2 &&
            Number.isFinite(coord[0]) &&
            Number.isFinite(coord[1]) &&
            coord[0] >= -180 &&
            coord[0] <= 180 &&
            coord[1] >= -90 &&
            coord[1] <= 90,
        ),
    );
  });
}

/** Spherical polygon area in km² (authalic radius). Holes subtract. */
export function rangeAreaKm2(range: RangeGeoJSON): number {
  let total = 0;
  for (const polygon of polygonsOf(range)) {
    const [outer, ...holes] = polygon.coordinates;
    if (!outer) continue;
    total += Math.abs(sphericalRingAreaKm2(outer));
    for (const hole of holes) {
      total -= Math.abs(sphericalRingAreaKm2(hole));
    }
  }
  return Math.max(0, total);
}

function sphericalRingAreaKm2(ring: number[][]): number {
  if (ring.length < 4) return 0;
  // Trapezoidal rule on the authalic sphere: Σ Δλ (2 + sin φ1 + sin φ2)
  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const lng1 = ring[i]?.[0];
    const lat1 = ring[i]?.[1];
    const lng2 = ring[i + 1]?.[0];
    const lat2 = ring[i + 1]?.[1];
    if (
      lng1 === undefined ||
      lat1 === undefined ||
      lng2 === undefined ||
      lat2 === undefined ||
      !Number.isFinite(lng1) ||
      !Number.isFinite(lat1) ||
      !Number.isFinite(lng2) ||
      !Number.isFinite(lat2)
    ) {
      continue;
    }
    const dLng = toRadians(normalizeLng(lng2 - lng1));
    area += dLng * (2 + Math.sin(toRadians(lat1)) + Math.sin(toRadians(lat2)));
  }
  return (Math.abs(area) * EARTH_RADIUS_KM * EARTH_RADIUS_KM) / 2;
}

export function locateRealm(
  point: LngLat,
  realms: Array<{ realm: BiogeographicRealm; range: RangeGeoJSON }>,
): BiogeographicRealm | null {
  for (const entry of realms) {
    if (pointInPolygon(point, entry.range)) return entry.realm;
  }
  return null;
}

export function midpoint(a: LngLat, b: LngLat): LngLat {
  return interpolateGeodesic(a, b, 0.5);
}

export { destinationPoint, initialBearing };
export type { RangeMultiPolygon };
