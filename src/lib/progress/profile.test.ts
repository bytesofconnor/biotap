import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import type { AtlasEntry, PlayerStats, RunResult } from "@/domain/types";
import {
  buildNaturalistProfile,
  formatProfileShare,
  median,
  nextFrontierRealm,
  profileTaxonGroup,
  strongestRealm,
} from "./profile";
import { aggregateRealmMastery } from "./mastery";

const emptyStats: PlayerStats = {
  streak: { current: 0, best: 0, lastCompletedDate: null },
  totalRuns: 0,
  totalPerfects: 0,
  bestDailyScore: 0,
  birdsRuns: 0,
};

function atlasEntry(speciesId: string, bestPercent: number): AtlasEntry {
  return {
    speciesId,
    discoveredAt: "2026-12-20T00:00:00.000Z",
    bestPercent,
    bestPoints: bestPercent,
    timesSeen: 1,
    lastMode: "daily",
  };
}

function dailyRun(date: string, score: number, distanceKm: number, percent: number): RunResult {
  const species = SPECIES_CATALOG[0]!;
  return {
    id: `daily-${date}`,
    date,
    mode: "daily",
    puzzleNumber: 1,
    guesses: [
      {
        speciesId: species.id,
        tap: { lng: 0, lat: 0 },
        usedPhotoHint: false,
        distanceKm,
        insideRange: distanceKm === 0,
        tappedRealm: species.realm,
        baseScore: percent,
        multiplier: 1,
        points: percent,
        percent,
      },
    ],
    totalScore: score,
    maxScore: 1000,
    perfects: percent >= 95 ? 1 : 0,
    completedAt: `${date}T12:00:00.000Z`,
  };
}

describe("naturalist profile metrics", () => {
  it("keeps empty metrics honest and never fabricates scores", () => {
    const profile = buildNaturalistProfile([], [], emptyStats, "2026-12-22");
    expect(profile.hasPlays).toBe(false);
    expect(profile.averageDailyScore.display).toBe("No plays yet");
    expect(profile.bestDailyScore.display).toBe("—");
    expect(profile.averagePinKm.display).toBe("No plays yet");
    expect(profile.medianPinKm.display).toBe("No plays yet");
    expect(profile.bullseyeCount.display).toBe("No plays yet");
    expect(profile.bestPin).toBeNull();
    expect(profile.toughestSpecies).toBeNull();
    expect(profile.strongestRealm).toBeNull();
    expect(profile.speciesFound).toBe(0);
    expect(profile.speciesTotal).toBe(SPECIES_CATALOG.length);
    expect(profile.career.current.title).toBe("Trail Scribe");
  });

  it("computes daily averages, pin distances, bullseyes, and highlights from real runs", () => {
    const snow = SPECIES_CATALOG.find((species) => species.id === "snow-leopard")!;
    const runs = [dailyRun("2026-12-21", 640, 180, 92), dailyRun("2026-12-22", 810, 40, 96)];
    const atlas = [atlasEntry(snow.id, 70), atlasEntry(SPECIES_CATALOG[1]!.id, 40)];
    const stats: PlayerStats = {
      ...emptyStats,
      streak: { current: 2, best: 4, lastCompletedDate: "2026-12-22" },
      totalRuns: 2,
      bestDailyScore: 810,
    };
    const profile = buildNaturalistProfile(runs, atlas, stats, "2026-12-22");
    expect(profile.averageDailyScore.value).toBe(725);
    expect(profile.bestDailyScore.value).toBe(810);
    expect(profile.averagePinKm.value).toBe(110);
    expect(profile.medianPinKm.value).toBe(110);
    expect(profile.bullseyeCount.value).toBe(2);
    expect(profile.bestPin?.detail).toBe("40 km");
    expect(profile.toughestSpecies?.detail).toBe("40%");
    expect(profile.dailyTrend).toHaveLength(2);
    expect(profile.currentStreak).toBe(2);
    expect(profile.longestStreak).toBe(4);
  });

  it("splits reptiles from amphibians and names strongest vs next frontier realms", () => {
    const axolotl = SPECIES_CATALOG.find((species) => species.id === "axolotl")!;
    const komodo = SPECIES_CATALOG.find((species) => species.id === "komodo-dragon")!;
    expect(profileTaxonGroup(axolotl)).toBe("Amphibians");
    expect(profileTaxonGroup(komodo)).toBe("Reptiles");

    const palearctic = SPECIES_CATALOG.filter((species) => species.realm === "Palearctic").slice(0, 4);
    const atlas = palearctic.map((species) => atlasEntry(species.id, 88));
    const rows = aggregateRealmMastery(SPECIES_CATALOG, atlas);
    expect(strongestRealm(rows)?.realm).toBe("Palearctic");
    expect(nextFrontierRealm(rows).discovered).toBe(0);
  });

  it("formats a share summary from live profile fields", () => {
    const profile = buildNaturalistProfile([], [], emptyStats, "2026-12-22");
    const text = formatProfileShare({ displayName: "Ridge", profile });
    expect(text).toContain("Ridge");
    expect(text).toContain("Rank: Trail Scribe");
    expect(text).toContain(`Species: 0 / ${SPECIES_CATALOG.length}`);
    expect(text).toContain("Best Daily: —");
    expect(text).toContain("/play");
  });

  it("computes a median for even and odd lists", () => {
    expect(median([])).toBeNull();
    expect(median([9, 1, 5])).toBe(5);
    expect(median([10, 2, 4, 8])).toBe(6);
  });
});
