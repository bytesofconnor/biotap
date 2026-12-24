import { describe, expect, it } from "vitest";
import { getSpecies } from "@/data";
import { destinationPoint } from "@/domain/geo";
import { scoreGuess } from "@/domain/scoring";
import { REALM_LOOKUP } from "@/data";
import { dailyMultiplierForRound, verifyGuess } from "./verifyGuess";

describe("verifyGuess", () => {
  const snowLeopard = getSpecies("snow-leopard");

  it("accepts a centroid tap as an inside-range max score", () => {
    const result = verifyGuess({
      speciesId: "snow-leopard",
      lat: snowLeopard.centroid.lat,
      lng: snowLeopard.centroid.lng,
      multiplier: 3,
      claim: { points: 300, percent: 100, insideRange: true, distanceKm: 0 },
    });
    expect(result.ok).toBe(true);
    expect(result.insideRange).toBe(true);
    expect(result.distanceKm).toBe(0);
    expect(result.centroidDistanceKm).toBeLessThan(1);
    expect(result.maxPoints).toBe(300);
    expect(result.expected?.points).toBe(300);
  });

  it("scores a far miss from range and centroid distance", () => {
    const far = destinationPoint(snowLeopard.centroid, 90, 4000);
    const expected = scoreGuess({
      tap: far,
      species: snowLeopard,
      multiplier: 1,
      realms: REALM_LOOKUP,
    });
    const result = verifyGuess({
      speciesId: "snow-leopard",
      lat: far.lat,
      lng: far.lng,
      claim: {
        points: expected.points,
        percent: expected.percent,
        insideRange: expected.insideRange,
        distanceKm: expected.distanceKm,
      },
    });
    expect(result.ok).toBe(true);
    expect(result.insideRange).toBe(false);
    expect(result.distanceKm).toBeGreaterThan(1000);
    expect(result.centroidDistanceKm).toBeGreaterThan(result.distanceKm);
    expect(result.expected?.points).toBe(expected.points);
  });

  it("rejects claimed scores that do not match the range geometry", () => {
    const far = destinationPoint(snowLeopard.centroid, 180, 5000);
    const result = verifyGuess({
      speciesId: "snow-leopard",
      lat: far.lat,
      lng: far.lng,
      multiplier: 1,
      claim: { points: 100, percent: 100, insideRange: true, distanceKm: 0 },
    });
    expect(result.ok).toBe(false);
    expect(result.reasons).toEqual(
      expect.arrayContaining(["inside-range-mismatch", "percent-mismatch", "points-mismatch"]),
    );
  });

  it("rejects unknown species and invalid coordinates", () => {
    expect(verifyGuess({ speciesId: "not-a-species", lat: 0, lng: 0 }).reasons).toContain(
      "unknown-species",
    );
    expect(verifyGuess({ speciesId: "snow-leopard", lat: 120, lng: 0 }).reasons).toContain(
      "invalid-coordinates",
    );
  });

  it("uses Daily 5 multipliers when verifying round scores", () => {
    expect(dailyMultiplierForRound(0)).toBe(1);
    expect(dailyMultiplierForRound(4)).toBe(3);
    const result = verifyGuess({
      speciesId: "snow-leopard",
      lat: snowLeopard.centroid.lat,
      lng: snowLeopard.centroid.lng,
      multiplier: dailyMultiplierForRound(4),
    });
    expect(result.expected?.points).toBe(300);
  });
});
