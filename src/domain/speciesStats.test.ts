import { describe, expect, it } from "vitest";
import {
  applySpeciesGuess,
  emptySpeciesStats,
  formatAtlasFieldRate,
  formatRevealCommunityCopy,
  instinctFromWhyHere,
  isExactSpeciesGuess,
  summarizeSpeciesStats,
} from "./speciesStats";

describe("species community telemetry helpers", () => {
  it("increments O(1) counters for distance, exact finds, and Why Here instinct", () => {
    let stats = emptySpeciesStats("snow-leopard");
    stats = applySpeciesGuess(stats, {
      speciesId: "snow-leopard",
      distanceKm: 80,
      points: 100,
      percent: 100,
      instinctAsked: true,
      instinctCorrect: true,
    });
    stats = applySpeciesGuess(stats, {
      speciesId: "snow-leopard",
      distanceKm: 900,
      points: 40,
      percent: 40,
      instinctAsked: true,
      instinctCorrect: false,
    });
    expect(stats.timesGuessed).toBe(2);
    expect(stats.totalDistanceKm).toBe(980);
    expect(stats.exactCount).toBe(1);
    expect(stats.instinctAsked).toBe(2);
    expect(stats.instinctCorrect).toBe(1);
  });

  it("treats a pin within 250 km or a 1000-point guess as exact", () => {
    expect(isExactSpeciesGuess({ distanceKm: 250, points: 10 })).toBe(true);
    expect(isExactSpeciesGuess({ distanceKm: 800, points: 1000 })).toBe(true);
    expect(isExactSpeciesGuess({ distanceKm: 800, points: 40, percent: 40 })).toBe(false);
  });

  it("hides community copy until five guesses land", () => {
    let stats = emptySpeciesStats("walrus");
    for (let i = 0; i < 4; i += 1) {
      stats = applySpeciesGuess(stats, { speciesId: "walrus", distanceKm: 100, instinctAsked: true, instinctCorrect: true });
    }
    expect(summarizeSpeciesStats(stats)).toBeNull();
    expect(formatRevealCommunityCopy(summarizeSpeciesStats(stats))).toBeNull();
    expect(formatAtlasFieldRate(summarizeSpeciesStats(stats))).toBeNull();

    stats = applySpeciesGuess(stats, { speciesId: "walrus", distanceKm: 100, instinctAsked: true, instinctCorrect: false });
    const summary = summarizeSpeciesStats(stats);
    expect(summary?.ready).toBe(true);
    expect(formatRevealCommunityCopy(summary)).toMatch(/Community avg miss/);
    expect(formatRevealCommunityCopy(summary)).toMatch(/nailed the Why Here\? clue/);
    expect(formatAtlasFieldRate(summary)).toMatch(/Community field rate/);
  });

  it("counts only answered Why Here beats as instinct samples", () => {
    expect(instinctFromWhyHere("correct")).toEqual({ instinctAsked: true, instinctCorrect: true });
    expect(instinctFromWhyHere("wrong")).toEqual({ instinctAsked: true, instinctCorrect: false });
    expect(instinctFromWhyHere("skipped")).toEqual({ instinctAsked: false, instinctCorrect: false });
  });
});
