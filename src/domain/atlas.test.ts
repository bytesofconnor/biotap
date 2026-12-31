import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import {
  discoverSpecies,
  filterCatalog,
  overallMasteryPercent,
  rankForProgress,
  rankProgress,
  realmMastery,
} from "./atlas";
import type { RoundGuess } from "./types";

const guess = (speciesId: string, percent: number): RoundGuess => ({
  speciesId,
  tap: { lng: 0, lat: 0 },
  usedPhotoHint: false,
  distanceKm: 0,
  insideRange: percent >= 95,
  tappedRealm: "Palearctic",
  baseScore: percent,
  multiplier: 1,
  points: percent,
  percent,
});

describe("atlas collection", () => {
  it("discovers a species and keeps the best score", () => {
    const first = discoverSpecies([], guess("snow-leopard", 80), "daily", "2026-12-22");
    expect(first).toHaveLength(1);
    const second = discoverSpecies(first, guess("snow-leopard", 95), "birds", "2026-12-23");
    expect(second[0]?.bestPercent).toBe(95);
    expect(second[0]?.timesSeen).toBe(2);
  });

  it("computes realm mastery across all 8 WWF realms", () => {
    const atlas = discoverSpecies([], guess("snow-leopard", 100), "daily", "2026-12-22");
    const mastery = realmMastery(SPECIES_CATALOG, atlas);
    expect(mastery).toHaveLength(8);
    const palearctic = mastery.find((row) => row.realm === "Palearctic");
    expect(palearctic?.discovered).toBe(1);
    expect(atlas).toHaveLength(1);
    expect(overallMasteryPercent(SPECIES_CATALOG, atlas)).toBe(
      Math.round((1 / SPECIES_CATALOG.length) * 100),
    );
  });

  it("filters by realm and taxon", () => {
    const birds = filterCatalog(SPECIES_CATALOG, "All", "Birds");
    expect(birds.every((species) => species.taxon === "Birds")).toBe(true);
    const oceanic = filterCatalog(SPECIES_CATALOG, "Oceanic", "All");
    expect(oceanic.every((species) => species.realm === "Oceanic")).toBe(true);
  });

  it("advances naturalist rank with discoveries and mastery", () => {
    expect(rankForProgress(0, 0).title).toBe("Trail Scribe");
    expect(rankForProgress(45, 80).title).toBe("Field Naturalist");
    expect(rankProgress(6, 10).next?.title).toBe("Canopy Reader");
  });
});
