import { describe, expect, it } from "vitest";
import { REALM_LOOKUP, SPECIES_CATALOG, getSpecies } from "@/data";
import {
  distanceToRangeKm,
  haversineKm,
  nearestPointOnRange,
  pointInPolygon,
} from "./geo";
import { polygonsOf } from "./range-shape";
import { scoreGuess } from "./scoring";
import type { LngLat, RangeGeoJSON, RangePolygon } from "./types";

function polygonRange(polygon: RangePolygon): RangeGeoJSON {
  return { type: "Polygon", coordinates: polygon.coordinates };
}

function interiorPoint(polygon: RangePolygon): LngLat {
  const ring = polygon.coordinates[0] ?? [];
  const range = polygonRange(polygon);
  let lng = 0;
  let lat = 0;
  let count = 0;
  for (const coord of ring.slice(0, -1)) {
    lng += coord[0] ?? 0;
    lat += coord[1] ?? 0;
    count += 1;
  }
  if (count > 0) {
    const centroid = { lng: lng / count, lat: lat / count };
    if (pointInPolygon(centroid, range)) return centroid;
  }

  const lngs = ring.map((coord) => coord[0] ?? 0);
  const lats = ring.map((coord) => coord[1] ?? 0);
  const west = Math.min(...lngs);
  const east = Math.max(...lngs);
  const south = Math.min(...lats);
  const north = Math.max(...lats);
  for (let x = 1; x < 12; x++) {
    for (let y = 1; y < 12; y++) {
      const candidate = {
        lng: west + ((east - west) * x) / 12,
        lat: south + ((north - south) * y) / 12,
      };
      if (pointInPolygon(candidate, range)) return candidate;
    }
  }

  for (let i = 0; i < ring.length - 1; i++) {
    const start = ring[i];
    const end = ring[i + 1];
    if (!start || !end) continue;
    const mid = {
      lng: ((start[0] ?? 0) + (end[0] ?? 0)) / 2,
      lat: ((start[1] ?? 0) + (end[1] ?? 0)) / 2,
    };
    const nudged = {
      lng: mid.lng + ((lng / Math.max(count, 1) - mid.lng) * 0.15),
      lat: mid.lat + ((lat / Math.max(count, 1) - mid.lat) * 0.15),
    };
    if (pointInPolygon(nudged, range)) return nudged;
  }

  throw new Error("Could not find an interior point");
}

describe("polar bear range scoring", () => {
  const polarBear = getSpecies("polar-bear");

  it("scores a tap inside the Canadian Arctic and Hudson Bay polygon as a direct hit", () => {
    const hudsonBay = { lng: -80, lat: 58 };
    const arctic = { lng: -76, lat: 64 };
    for (const tap of [hudsonBay, arctic]) {
      expect(pointInPolygon(tap, polarBear.range), `${tap.lat},${tap.lng}`).toBe(true);
      expect(distanceToRangeKm(tap, polarBear.range)).toBe(0);
      const scored = scoreGuess({
        tap,
        species: polarBear,
        multiplier: 1,
        realms: REALM_LOOKUP,
      });
      expect(scored.distanceKm).toBe(0);
      expect(scored.percent).toBe(100);
      expect(scored.insideRange).toBe(true);
    }
  });

  it("scores northern Quebec just south of Hudson Bay as a close miss, not a polar miss", () => {
    const tap = { lng: -76, lat: 55 };
    const distanceKm = distanceToRangeKm(tap, polarBear.range);
    const nearest = nearestPointOnRange(tap, polarBear.range);
    const scored = scoreGuess({
      tap,
      species: polarBear,
      multiplier: 1,
      realms: REALM_LOOKUP,
    });

    expect(pointInPolygon(tap, polarBear.range)).toBe(false);
    expect(distanceKm).toBeLessThan(800);
    expect(distanceKm).toBeGreaterThan(200);
    expect(distanceKm).not.toBeGreaterThan(5000);
    expect(scored.percent).toBeGreaterThan(70);
    expect(scored.distanceKm).toBeCloseTo(distanceKm, 5);
    expect(haversineKm(tap, nearest)).toBeCloseTo(distanceKm, 0);
    expect(nearest.lat).toBeGreaterThan(55);
    expect(nearest.lng).toBeLessThan(-60);
  });
});

describe("catalog nearest-range scoring", () => {
  it("treats an interior tap in every polygon of the expanded catalog as a direct hit", () => {
    expect(SPECIES_CATALOG.length).toBeGreaterThanOrEqual(87);
    for (const species of SPECIES_CATALOG) {
      const polygons = polygonsOf(species.range);
      expect(polygons.length, species.id).toBeGreaterThan(0);
      polygons.forEach((polygon, polygonIndex) => {
        const tap = interiorPoint(polygon);
        const range = polygonRange(polygon);
        expect(pointInPolygon(tap, range), `${species.id} polygon ${polygonIndex}`).toBe(true);
        expect(pointInPolygon(tap, species.range), `${species.id} polygon ${polygonIndex}`).toBe(true);
        expect(distanceToRangeKm(tap, species.range), `${species.id} polygon ${polygonIndex}`).toBe(0);
        const scored = scoreGuess({
          tap,
          species,
          multiplier: 1,
          realms: REALM_LOOKUP,
        });
        expect(scored.percent, `${species.id} polygon ${polygonIndex}`).toBe(100);
        const nearest = nearestPointOnRange(tap, species.range);
        expect(haversineKm(tap, nearest), `${species.id} polygon ${polygonIndex}`).toBeLessThan(1);
        expect(Math.abs(haversineKm(tap, nearest) - distanceToRangeKm(tap, species.range))).toBeLessThan(1);
      });
    }
  });

  it("measures nearest-edge distance across every MultiPolygon part", () => {
    const islands: RangeGeoJSON = {
      type: "MultiPolygon",
      coordinates: [
        [
          [
            [0, 0],
            [2, 0],
            [2, 2],
            [0, 2],
            [0, 0],
          ],
        ],
        [
          [
            [20, 20],
            [22, 20],
            [22, 22],
            [20, 22],
            [20, 20],
          ],
        ],
      ],
    };
    const tap = { lng: 23, lat: 21 };
    const nearest = nearestPointOnRange(tap, islands);
    const distanceKm = distanceToRangeKm(tap, islands);
    expect(distanceKm).toBeLessThan(200);
    expect(nearest.lng).toBeGreaterThan(19);
    expect(Math.abs(haversineKm(tap, nearest) - distanceKm)).toBeLessThan(1);
    expect(pointInPolygon({ lng: 21, lat: 21 }, islands)).toBe(true);
    expect(distanceToRangeKm({ lng: 21, lat: 21 }, islands)).toBe(0);
  });
});
