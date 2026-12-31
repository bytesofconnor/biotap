import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG, getSpecies } from "@/data";
import {
  cardStageForSpecies,
  catalogLabelForSpecies,
  emptyGameHistory,
  formatRangeKm2,
  iucnPipForSpecies,
  naturalistChecksForSpecies,
  rarityForSpecies,
  specimenCardStats,
} from "./specimenCards";
import type { Species } from "@/domain/types";

function stub(partial: Partial<Species> & Pick<Species, "id" | "conservation" | "microEndemic">): Species {
  const base = getSpecies("snow-leopard");
  return { ...base, ...partial, fieldNote: { ...base.fieldNote, ...(partial.fieldNote ?? {}) } };
}

describe("specimen card rarity pyramid", () => {
  it("maps Critically Endangered species to Apex regardless of range", () => {
    expect(rarityForSpecies(stub({ id: "kakapo", conservation: "Critically Endangered", microEndemic: false }))).toBe(
      "Apex",
    );
    expect(rarityForSpecies(getSpecies("kakapo"))).toBe("Apex");
  });

  it("maps Endangered micro-endemics to Apex and other Endangered species to Rare", () => {
    expect(
      rarityForSpecies(stub({ id: "snow-leopard", conservation: "Endangered", microEndemic: true, iucnCode: "EN" })),
    ).toBe("Apex");
    expect(
      rarityForSpecies(stub({ id: "snow-leopard", conservation: "Endangered", microEndemic: false, iucnCode: "EN" })),
    ).toBe("Rare");
  });

  it("maps Vulnerable to Rare, Near Threatened to Uncommon, and Least Concern endemics to Uncommon", () => {
    expect(rarityForSpecies(stub({ id: "snow-leopard", conservation: "Vulnerable", microEndemic: false }))).toBe("Rare");
    expect(rarityForSpecies(stub({ id: "snow-leopard", conservation: "Near Threatened", microEndemic: false }))).toBe(
      "Uncommon",
    );
    expect(rarityForSpecies(stub({ id: "snow-leopard", conservation: "Least Concern", microEndemic: true }))).toBe(
      "Uncommon",
    );
    expect(rarityForSpecies(stub({ id: "snow-leopard", conservation: "Least Concern", microEndemic: false }))).toBe(
      "Common",
    );
  });

  it("derives a rarity for every catalog species from real IUCN metadata", () => {
    const counts = { Apex: 0, Rare: 0, Uncommon: 0, Common: 0 };
    for (const species of SPECIES_CATALOG) {
      const rarity = rarityForSpecies(species);
      counts[rarity] += 1;
      const pip = iucnPipForSpecies(species);
      if (pip === "CR") expect(rarity).toBe("Apex");
      if (pip === "VU") expect(rarity).toBe("Rare");
    }
    expect(counts.Apex + counts.Rare + counts.Uncommon + counts.Common).toBe(SPECIES_CATALOG.length);
    expect(counts.Apex).toBeGreaterThan(0);
    expect(counts.Common).toBeGreaterThan(0);
  });

  it("builds real biological stats and a stable catalog number", () => {
    const snow = getSpecies("snow-leopard");
    const stats = specimenCardStats(snow);
    expect(stats.elevation.length).toBeGreaterThan(0);
    expect(stats.rangeKm2).toBeGreaterThan(0);
    expect(stats.rangeFootprint).toMatch(/km²/);
    expect(stats.trophicRole).toMatch(/Mammal/);
    expect(catalogLabelForSpecies("snow-leopard")).toMatch(
      new RegExp(`^#\\d{3} \\/ ${SPECIES_CATALOG.length}$`),
    );
    expect(formatRangeKm2(12400)).toBe("12,400 km²");
  });
});

describe("specimen card game mastery", () => {
  it("keeps unseen species as silhouettes and sighted species as field plates", () => {
    const history = emptyGameHistory();
    expect(cardStageForSpecies("snow-leopard", history)).toBe(1);
    history.atlas = [
      {
        speciesId: "snow-leopard",
        discoveredAt: "2026-12-01T00:00:00.000Z",
        bestPercent: 88,
        bestPoints: 88,
        timesSeen: 2,
        lastMode: "daily",
      },
    ];
    expect(cardStageForSpecies("snow-leopard", history)).toBe(2);
    expect(naturalistChecksForSpecies("snow-leopard", history).filter((check) => check.earned)).toHaveLength(1);
  });

  it("awards the foil plate only after all three cross-mode checks", () => {
    const history = emptyGameHistory();
    history.atlas = [
      {
        speciesId: "snow-leopard",
        discoveredAt: "2026-12-01T00:00:00.000Z",
        bestPercent: 91,
        bestPoints: 91,
        timesSeen: 1,
        lastMode: "daily",
      },
    ];
    history.cousinsSpeciesIds = ["snow-leopard"];
    expect(cardStageForSpecies("snow-leopard", history)).toBe(2);
    history.transectSpeciesIds = ["snow-leopard"];
    expect(cardStageForSpecies("snow-leopard", history)).toBe(3);
  });
});
