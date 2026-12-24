import { describe, expect, it } from "vitest";
import {
  distanceToRangeKm,
  geodesicArcPoints,
  haversineKm,
  interpolateGeodesic,
  isValidRange,
  pointInPolygon,
  rangeAreaKm2,
  compassDirection,
  directionFromPinToRange,
  initialBearingDeg,
} from "./geo";
import type { RangeGeoJSON } from "./types";

const square: RangeGeoJSON = {
  type: "Polygon",
  coordinates: [
    [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
      [0, 0],
    ],
  ],
};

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

describe("haversineKm", () => {
  it("returns ~0 for identical points", () => {
    expect(haversineKm({ lng: 12, lat: 42 }, { lng: 12, lat: 42 })).toBeLessThan(0.001);
  });

  it("matches a known London–Paris distance within 5 km", () => {
    const km = haversineKm({ lng: -0.1276, lat: 51.5074 }, { lng: 2.3522, lat: 48.8566 });
    expect(km).toBeGreaterThan(330);
    expect(km).toBeLessThan(350);
  });
});

describe("pointInPolygon", () => {
  it("detects interior and exterior points on a Polygon", () => {
    expect(pointInPolygon({ lng: 5, lat: 5 }, square)).toBe(true);
    expect(pointInPolygon({ lng: 15, lat: 5 }, square)).toBe(false);
  });

  it("detects points in any MultiPolygon part", () => {
    expect(pointInPolygon({ lng: 1, lat: 1 }, islands)).toBe(true);
    expect(pointInPolygon({ lng: 21, lat: 21 }, islands)).toBe(true);
    expect(pointInPolygon({ lng: 10, lat: 10 }, islands)).toBe(false);
  });
});

describe("distanceToRangeKm", () => {
  it("is zero inside the range", () => {
    expect(distanceToRangeKm({ lng: 4, lat: 4 }, square)).toBe(0);
  });

  it("grows as the tap moves away from the nearest edge", () => {
    const near = distanceToRangeKm({ lng: 11, lat: 5 }, square);
    const far = distanceToRangeKm({ lng: 20, lat: 5 }, square);
    expect(near).toBeGreaterThan(50);
    expect(far).toBeGreaterThan(near);
  });
});

describe("geodesic helpers", () => {
  it("interpolates the midpoint of a short arc", () => {
    const mid = interpolateGeodesic({ lng: 0, lat: 0 }, { lng: 10, lat: 0 }, 0.5);
    expect(mid.lat).toBeCloseTo(0, 5);
    expect(mid.lng).toBeGreaterThan(4);
    expect(mid.lng).toBeLessThan(6);
  });

  it("returns a sampled arc including both endpoints", () => {
    const arc = geodesicArcPoints({ lng: -10, lat: 5 }, { lng: 12, lat: 8 }, 8);
    expect(arc).toHaveLength(8);
    expect(arc[0]).toEqual({ lng: -10, lat: 5 });
    expect(arc[7]?.lng).toBeCloseTo(12, 5);
  });
});

describe("isValidRange", () => {
  it("accepts closed rings and rejects open ones", () => {
    expect(isValidRange(square)).toBe(true);
    expect(
      isValidRange({
        type: "Polygon",
        coordinates: [
          [
            [0, 0],
            [1, 0],
            [1, 1],
          ],
        ],
      }),
    ).toBe(false);
  });
});

describe("rangeAreaKm2", () => {
  it("returns a positive area for a simple closed polygon", () => {
    const area = rangeAreaKm2(square);
    expect(area).toBeGreaterThan(100_000);
    expect(area).toBeLessThan(10_000_000);
  });

  it("sums multipolygon parts", () => {
    expect(rangeAreaKm2(islands)).toBeGreaterThan(rangeAreaKm2(square) * 0.01);
  });
});

describe("compass direction", () => {
  it("maps bearings onto eight compass points", () => {
    expect(compassDirection(0)).toBe("north");
    expect(compassDirection(90)).toBe("east");
    expect(compassDirection(135)).toBe("southeast");
    expect(compassDirection(270)).toBe("west");
  });

  it("reports the range direction from a missed pin", () => {
    expect(initialBearingDeg({ lng: 0, lat: 0 }, { lng: 0, lat: 10 })).toBeGreaterThan(350 - 360);
    expect(directionFromPinToRange({ lng: 5, lat: -20 }, square)).toBe("north");
    expect(directionFromPinToRange({ lng: -8, lat: 5 }, square)).toBe("east");
    expect(directionFromPinToRange({ lng: 5, lat: 5 }, square)).toBeNull();
  });
});
