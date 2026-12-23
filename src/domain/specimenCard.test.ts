import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG, getSpecies } from "@/data";
import { taxonBadgeLabel } from "@/domain/specimenCard";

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
