import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG, getSpecies } from "@/data";
import { findSpoilerTokens } from "@/domain/spoiler";
import {
  binomialLeaksGeography,
  LATIN_GEOGRAPHIC_EPITHETS,
  RANGE_FOOTPRINT_THRESHOLDS_KM2,
  rangeFootprintLabel,
  showBinomialOnSpecimenCard,
  specimenElevationSpec,
  specimenFieldSpecs,
  taxonBadgeLabel,
} from "@/domain/specimenCard";

describe("taxonBadgeLabel", () => {
  it("labels whale shark as Shark rather than a marine-plant mix", () => {
    expect(taxonBadgeLabel(getSpecies("whale-shark"))).toBe("Shark");
  });

  it("maps marine, plant, mammal, fish, reptile, and amphibian species accurately", () => {
    expect(taxonBadgeLabel(getSpecies("antarctic-hair-grass"))).toBe("Plant");
    expect(taxonBadgeLabel(getSpecies("blue-whale"))).toBe("Mammal");
    expect(taxonBadgeLabel(getSpecies("ocean-sunfish"))).toBe("Fish");
    expect(taxonBadgeLabel(getSpecies("coconut-crab"))).toBe("Marine");
    expect(taxonBadgeLabel(getSpecies("leatherback-sea-turtle"))).toBe("Reptile");
    expect(taxonBadgeLabel(getSpecies("axolotl"))).toBe("Amphibian");
    expect(taxonBadgeLabel(getSpecies("snow-leopard"))).toBe("Mammal");
  });

  it("never labels an animal as Marine & Plant", () => {
    for (const species of SPECIES_CATALOG) {
      const label = taxonBadgeLabel(species);
      expect(label, species.id).not.toMatch(/Marine & Plant/i);
      if (species.taxon !== "Marine & Plants" || !/tree|grass|sequoia|baobab|welwitschia|rafflesia|puya|andes/i.test(species.commonName)) {
        if (species.taxon === "Marine & Plants" && /whale|seal|narwhal|shark|fish|coelacanth|crab|insect/i.test(species.commonName)) {
          expect(label, species.id).not.toBe("Plant");
        }
      }
    }
  });
});

describe("binomial geography gating", () => {
  it("omits only geographic-epithet binomials pre-guess and shows all post-reveal", () => {
    const geo = SPECIES_CATALOG.filter((species) => binomialLeaksGeography(species.binomial));
    const clean = SPECIES_CATALOG.filter((species) => !binomialLeaksGeography(species.binomial));
    expect(geo.length + clean.length).toBe(SPECIES_CATALOG.length);
    expect(geo.length).toBeGreaterThanOrEqual(32);
    expect(geo.some((species) => species.id === "snowy-owl")).toBe(true);
    expect(geo.some((species) => species.id === "axolotl")).toBe(true);
    expect(geo.some((species) => species.id === "namaqua-sandgrouse")).toBe(true);
    expect(geo.some((species) => species.id === "komodo-dragon")).toBe(true);
    expect(geo.some((species) => species.id === "aye-aye")).toBe(true);
    expect(clean.some((species) => species.id === "whale-shark")).toBe(true);

    for (const species of geo) {
      expect(showBinomialOnSpecimenCard(species, false), species.id).toBe(false);
      expect(showBinomialOnSpecimenCard(species, true), species.id).toBe(true);
      const epithetHit = LATIN_GEOGRAPHIC_EPITHETS.some((epithet) =>
        species.binomial.toLowerCase().includes(epithet),
      );
      expect(epithetHit, species.binomial).toBe(true);
    }
    for (const species of clean) {
      expect(showBinomialOnSpecimenCard(species, false), species.id).toBe(true);
    }
  });
});

describe("field specs strip", () => {
  it("covers range, earth force, and elevation for all 150 with zero spoilers", () => {
    const footprintCounts = {
      "Pocket endemic": 0,
      Regional: 0,
      Broad: 0,
      "Very wide": 0,
    };
    expect(RANGE_FOOTPRINT_THRESHOLDS_KM2.pocket).toBe(100_000);
    expect(RANGE_FOOTPRINT_THRESHOLDS_KM2.regional).toBe(1_000_000);
    expect(RANGE_FOOTPRINT_THRESHOLDS_KM2.broad).toBe(8_000_000);

    for (const species of SPECIES_CATALOG) {
      const specs = specimenFieldSpecs(species);
      footprintCounts[specs.range] += 1;
      expect(specs.earthForce.length, species.id).toBeGreaterThan(0);
      expect(specs.elevation.length, species.id).toBeGreaterThan(0);
      expect(specs.elevation.replace(/\u00a0/g, " ").length, `${species.id} elevation length`).toBeLessThanOrEqual(34);
      expect(findSpoilerTokens(specs.range), species.id).toEqual([]);
      expect(findSpoilerTokens(specs.earthForce), species.id).toEqual([]);
      expect(findSpoilerTokens(specs.elevation), species.id).toEqual([]);
      expect(findSpoilerTokens(specimenElevationSpec(species)), species.id).toEqual([]);
    }

    expect(footprintCounts["Pocket endemic"]).toBeGreaterThan(30);
    expect(footprintCounts.Regional).toBeGreaterThan(20);
    expect(footprintCounts.Broad).toBeGreaterThan(40);
    expect(footprintCounts["Very wide"]).toBeGreaterThan(5);
    expect(rangeFootprintLabel(getSpecies("kakapo"))).toBe("Pocket endemic");
    expect(rangeFootprintLabel(getSpecies("bald-eagle"))).toBe("Very wide");
    expect(rangeFootprintLabel(getSpecies("whale-shark"))).toBe("Broad");
    expect(specimenElevationSpec(getSpecies("whale-shark"))).toBe("Surface to 1,000+\u00a0m");
    expect(Object.values(footprintCounts).reduce((a, b) => a + b, 0)).toBe(SPECIES_CATALOG.length);
  });
});
