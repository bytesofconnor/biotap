import { describe, expect, it } from "vitest";
import { REALM_LOOKUP, getSpecies } from "@/data";
import {
  DAILY_MAX_SCORE,
  PHOTO_HINT_PENALTY,
  REALM_BIOME_FLOOR,
  REALM_INTUITION_FLOOR,
  formatRangeDistance,
  outsideRangeBase,
  scoreGuess,
} from "./scoring";

describe("outsideRangeBase", () => {
  it("decays exponentially with distance", () => {
    expect(outsideRangeBase(0, 1400)).toBe(100);
    expect(outsideRangeBase(1400, 1400)).toBe(Math.round(100 * Math.exp(-1)));
    expect(outsideRangeBase(2800, 1400)).toBeLessThan(outsideRangeBase(1400, 1400));
  });
});

describe("scoreGuess", () => {
  const snowLeopard = getSpecies("snow-leopard");
  const kakapo = getSpecies("kakapo");

  it("awards 100 base points inside the native range", () => {
    const result = scoreGuess({
      tap: snowLeopard.centroid,
      species: snowLeopard,
      multiplier: 1,
      realms: REALM_LOOKUP,
    });
    expect(result.insideRange).toBe(true);
    expect(result.baseScore).toBe(100);
    expect(result.points).toBe(100);
  });

  it("applies escalating multipliers", () => {
    const result = scoreGuess({
      tap: snowLeopard.centroid,
      species: snowLeopard,
      multiplier: 3,
      realms: REALM_LOOKUP,
    });
    expect(result.points).toBe(300);
  });

  it("uses a tighter decay for micro-endemics", () => {
    const far = { lng: kakapo.centroid.lng + 18, lat: kakapo.centroid.lat };
    const endemic = scoreGuess({
      tap: far,
      species: kakapo,
      multiplier: 1,
      realms: REALM_LOOKUP,
    });
    const wide = scoreGuess({
      tap: far,
      species: { ...kakapo, microEndemic: false },
      multiplier: 1,
      realms: REALM_LOOKUP,
    });
    expect(endemic.baseScore).toBeLessThanOrEqual(wide.baseScore);
  });

  it("floors same-realm same-climate misses at 25 base points", () => {
    const result = scoreGuess({
      tap: { lng: 10, lat: 50 },
      species: snowLeopard,
      multiplier: 1,
      realms: REALM_LOOKUP,
    });
    expect(result.insideRange).toBe(false);
    expect(result.tappedRealm).toBe("Palearctic");
    expect(result.baseScore).toBeGreaterThanOrEqual(REALM_BIOME_FLOOR);
    expect(result.ecologyFloor).toBe("realm-biome");
    expect(result.ecologyFloorNote).toBe("Right realm & habitat — +25% floor");
  });

  it("floors same-realm different-climate misses at 10 base points", () => {
    const result = scoreGuess({
      tap: { lng: 30, lat: 32 },
      species: snowLeopard,
      multiplier: 1,
      realms: REALM_LOOKUP,
    });
    expect(result.insideRange).toBe(false);
    expect(result.tappedRealm).toBe("Palearctic");
    expect(result.baseScore).toBeGreaterThanOrEqual(REALM_INTUITION_FLOOR);
    expect(result.ecologyFloor).toBe("realm");
    expect(result.ecologyFloorNote).toBe("Right biogeographic realm — +10% floor");
  });

  it("subtracts the birds photo-hint penalty", () => {
    const result = scoreGuess({
      tap: snowLeopard.centroid,
      species: snowLeopard,
      multiplier: 1,
      usedPhotoHint: true,
      realms: REALM_LOOKUP,
    });
    expect(result.baseScore).toBe(100 - PHOTO_HINT_PENALTY);
  });

  it("caps a perfect Daily 5 at 1,000", () => {
    expect(DAILY_MAX_SCORE).toBe(100 * (1 + 1 + 2 + 3 + 3));
  });

  it("describes reveal distance without a second gold pill", () => {
    expect(formatRangeDistance(0)).toBe("Inside native range · Direct hit");
    expect(formatRangeDistance(5431)).toBe("5,431 km from nearest native range");
  });
});
