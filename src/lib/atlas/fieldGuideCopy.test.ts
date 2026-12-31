import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG, getSpecies } from "@/data";
import { REALM_DEFINITIONS } from "@/data/realms";
import { TAXON_GROUPS, WWF_REALMS } from "@/domain/types";
import { DRIVER_ORDER, DRIVERS, driverForSpecies } from "@/lib/earthForces/drivers";
import {
  ATLAS_GUIDE_CONCEPTS,
  catalogMembersForGuideItem,
  jumpPillLabel,
} from "./fieldGuideCopy";

describe("atlas field guide copy", () => {
  it("covers every realm, taxon, and earth force with catalog-backed examples", () => {
    expect(ATLAS_GUIDE_CONCEPTS.realm.items.map((item) => item.id)).toEqual([...WWF_REALMS]);
    expect(ATLAS_GUIDE_CONCEPTS.taxon.items.map((item) => item.id)).toEqual([...TAXON_GROUPS]);
    expect(ATLAS_GUIDE_CONCEPTS.force.items.map((item) => item.id)).toEqual([...DRIVER_ORDER]);

    for (const concept of Object.values(ATLAS_GUIDE_CONCEPTS)) {
      expect(concept.sentence.length).toBeGreaterThan(40);
      expect(concept.tip.length).toBeGreaterThan(20);
      for (const item of concept.items) {
        const example = getSpecies(item.exampleSpeciesId);
        expect(example.commonName.length).toBeGreaterThan(2);
        const members = catalogMembersForGuideItem(concept.kind, item.id);
        expect(members.some((species) => species.id === example.id), `${item.id} example`).toBe(true);
        expect(item.blurb.endsWith(".")).toBe(true);
        expect(item.tip.endsWith(".")).toBe(true);
        expect(item.stripBlurb.length).toBeGreaterThan(8);
      }
    }
  });

  it("keeps Marine & Plants honest about the mixed catalog bucket", () => {
    const members = catalogMembersForGuideItem("taxon", "Marine & Plants");
    const names = members.map((species) => species.commonName);
    expect(names).toEqual(
      expect.arrayContaining([
        "Giant Sequoia",
        "Blue Whale",
        "Narwhal",
        "Whale Shark",
        "Ocean Sunfish",
        "West Indian Ocean Coelacanth",
        "Coconut Crab",
        "Lord Howe Island Stick Insect",
        "Leopard Seal",
        "Welwitschia",
        "Antarctic Hair Grass",
      ]),
    );
    expect(members.length).toBeGreaterThanOrEqual(15);
    expect(SPECIES_CATALOG.find((species) => species.id === "beluga")?.taxon).toBe("Mammals");
    expect(SPECIES_CATALOG.find((species) => species.id === "hawaiian-monk-seal")?.taxon).toBe("Mammals");
    expect(ATLAS_GUIDE_CONCEPTS.taxon.items.find((item) => item.id === "Marine & Plants")?.blurb).toMatch(
      /Leopard Seal/,
    );
    expect(ATLAS_GUIDE_CONCEPTS.taxon.items.find((item) => item.id === "Marine & Plants")?.blurb).toMatch(/Narwhal/);
    expect(ATLAS_GUIDE_CONCEPTS.taxon.items.find((item) => item.id === "Marine & Plants")?.blurb).toMatch(/Mammals/);
  });

  it("describes Oceanic as open-ocean animals plus remote islands", () => {
    const oceanic = REALM_DEFINITIONS.find((realm) => realm.realm === "Oceanic");
    expect(oceanic?.blurb).toMatch(/Blue Whale/);
    expect(oceanic?.blurb).toMatch(/Ocean Sunfish/);
    expect(oceanic?.blurb).toMatch(/Leatherback Sea Turtle/);
    expect(oceanic?.blurb).toMatch(/islands/);
    expect(getSpecies("blue-whale").realm).toBe("Oceanic");
    expect(getSpecies("ocean-sunfish").realm).toBe("Oceanic");
    expect(getSpecies("leatherback-sea-turtle").realm).toBe("Oceanic");
  });

  it("rewrites Temperate & Boreal and Deep Trench in plain English", () => {
    expect(DRIVERS["temperate-forest"].blurb).toBe(
      "Woods and northern forests with real seasons: warm summers, cold winters, and a burst of spring growth.",
    );
    expect(DRIVERS["temperate-forest"].blurb).not.toMatch(/westerlies|freeze-thaw/i);
    expect(DRIVERS["deep-trench"].id).toBe("deep-trench");
    expect(DRIVERS["deep-trench"].label).toBe("Deep Trench");
    expect(DRIVERS["deep-trench"].blurb).toMatch(/Wallace/);
    expect(DRIVERS["deep-trench"].blurb).not.toMatch(/Mariana/i);
    expect(driverForSpecies(getSpecies("komodo-dragon")).driverId).toBe("deep-trench");
  });

  it("uses short, honest jump-pill labels", () => {
    expect(jumpPillLabel(0)).toBe("0 discovered · back to globe ↑");
    expect(jumpPillLabel(1)).toBe("View 1 species on globe ↑");
    expect(jumpPillLabel(13)).toBe("View 13 species on globe ↑");
  });
});
