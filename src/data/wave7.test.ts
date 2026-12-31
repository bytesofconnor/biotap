import { describe, expect, it } from "vitest";
import { isValidRange, pointInPolygon } from "@/domain/geo";
import { polygonsOf } from "@/domain/range-shape";
import { BIRD_SPECIES, SPECIES_CATALOG, getSpecies } from "@/data";
import { WAVE7_AUDIT_BY_ID, WAVE7_RANGE_IDS, WAVE7_RANGES } from "@/data/wave7";

describe("wave 7 scientific accuracy", () => {
  it("keeps 150 species and 50 birds after the range and taxonomy merge", () => {
    expect(SPECIES_CATALOG.length).toBeGreaterThanOrEqual(150);
    expect(BIRD_SPECIES.length).toBeGreaterThanOrEqual(50);
  });

  it("merges all 33 upgraded polygons as valid GeoJSON with non-empty rings", () => {
    expect(WAVE7_RANGE_IDS).toHaveLength(33);
    for (const id of WAVE7_RANGE_IDS) {
      const range = WAVE7_RANGES[id];
      expect(range).toBeTruthy();
      expect(isValidRange(range!)).toBe(true);
      for (const polygon of polygonsOf(range!)) {
        expect(polygon.coordinates.length).toBeGreaterThan(0);
        for (const ring of polygon.coordinates) {
          expect(ring.length).toBeGreaterThanOrEqual(4);
        }
      }
      const species = getSpecies(id);
      expect(species.range.type === "Polygon" || species.range.type === "MultiPolygon").toBe(true);
      expect(pointInPolygon(species.centroid, species.range)).toBe(true);
    }
  });

  it("applies verified IUCN statuses and leaves unverified species as Status unverified", () => {
    expect(getSpecies("snowy-owl").conservation).toBe("Vulnerable");
    expect(getSpecies("wandering-albatross").conservation).toBe("Vulnerable");
    expect(getSpecies("aldabra-giant-tortoise").conservation).toBe("Status unverified");
    expect(getSpecies("antarctic-hair-grass").conservation).toBe("Status unverified");
    expect(getSpecies("olm").conservation).toBe("Vulnerable");
    expect(getSpecies("welwitschia").conservation).toBe("Status unverified");
    expect(WAVE7_AUDIT_BY_ID["wandering-albatross"]?.iucnStatus).toBe("VU");
    expect(WAVE7_AUDIT_BY_ID["olm"]?.iucnStatus).toBe("VU");
  });

  it("applies the two taxonomy fixes and the wild Bactrian camel accuracy note", () => {
    expect(getSpecies("vicuna").binomial).toBe("Vicugna vicugna");
    expect(getSpecies("rafflesia").binomial).toBe("Rafflesia arnoldi");
    expect(getSpecies("kakapo").binomial).toBe("Strigops habroptila");
    expect(getSpecies("galapagos-tortoise").binomial).toBe("Chelonoidis niger complex");
    const camel = getSpecies("wild-bactrian-camel");
    expect(camel.conservation).toBe("Endangered");
    expect(camel.accuracyNote).toMatch(/IUCN Endangered/);
    expect(camel.accuracyNote).toMatch(/GBIF has no species-level occurrence count/);
    expect(camel.fieldNote.body).toMatch(/GBIF has no species-level/);
  });
});
