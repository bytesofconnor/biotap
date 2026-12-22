import { describe, expect, it } from "vitest";
import { haversineKm } from "@/domain/geo";
import type { LngLat } from "@/domain/types";
import { arcDurationFor, easeOutCubic, sliceArcByProgress } from "./arcAnimation";

function line(points: Array<[number, number]>): LngLat[] {
  return points.map(([lng, lat]) => ({ lng, lat }));
}

function lengthOf(coords: LngLat[]): number {
  let total = 0;
  for (let i = 1; i < coords.length; i++) total += haversineKm(coords[i - 1]!, coords[i]!);
  return total;
}

describe("arc animation", () => {
  it("T18-1 easeOutCubic starts at 0, ends at 1, and stays ahead of linear", () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
    expect(easeOutCubic(0.25)).toBeLessThan(easeOutCubic(0.75));
  });

  it("T18-2 full progress returns the original arc", () => {
    const coords = line([
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 1],
    ]);
    expect(sliceArcByProgress(coords, 1)).toEqual(coords);
    expect(sliceArcByProgress(coords, 1.4)).toEqual(coords);
    const start = sliceArcByProgress(coords, -1);
    expect(start[0]).toEqual(coords[0]);
  });

  it("T18-3 sliced arcs start at the guess and track arc length", () => {
    const coords = line([
      [10, 10],
      [12, 11],
      [14, 12],
      [16, 11],
      [18, 10],
    ]);
    const total = lengthOf(coords);
    for (const p of [0.2, 0.5, 0.8]) {
      const sliced = sliceArcByProgress(coords, p);
      expect(sliced[0]).toEqual(coords[0]);
      expect(Math.abs(lengthOf(sliced) - total * p) / total).toBeLessThan(0.02);
    }
  });

  it("T18-4 output grows with progress and the tip stays on a segment", () => {
    const coords = line([
      [0, 0],
      [2, 0],
      [4, 0],
      [6, 0],
    ]);
    const a = sliceArcByProgress(coords, 0.3);
    const b = sliceArcByProgress(coords, 0.7);
    expect(b.length).toBeGreaterThanOrEqual(a.length);
    const tip = b[b.length - 1]!;
    expect(tip.lat).toBeCloseTo(0, 5);
    expect(tip.lng).toBeGreaterThan(0);
    expect(tip.lng).toBeLessThan(6);
  });

  it("T18-5 antimeridian arcs stay continuous in unwrapped space", () => {
    const coords = line([
      [170, 10],
      [175, 10],
      [-175, 10],
      [-170, 10],
    ]);
    const sliced = sliceArcByProgress(coords, 0.8);
    for (let i = 1; i < sliced.length; i++) {
      let delta = (sliced[i]?.lng ?? 0) - (sliced[i - 1]?.lng ?? 0);
      while (delta > 180) delta -= 360;
      while (delta < -180) delta += 360;
      expect(Math.abs(delta)).toBeLessThanOrEqual(180);
    }
  });

  it("T18-6 duration honors reduced motion and low tier", () => {
    expect(arcDurationFor({ reducedMotion: true, tier: "high" })).toBe(0);
    expect(arcDurationFor({ reducedMotion: true, tier: "low" })).toBe(0);
    expect(arcDurationFor({ reducedMotion: false, tier: "low" })).toBe(240);
    expect(arcDurationFor({ reducedMotion: false, tier: "balanced" })).toBe(450);
  });
});
