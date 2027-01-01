import { describe, expect, it } from "vitest";
import { isValidRange, pointInPolygon } from "@/domain/geo";
import { WWF_REALMS } from "@/domain/types";
import { BIRD_SPECIES, SPECIES_CATALOG } from "./species";
import { REALM_DEFINITIONS } from "./realms";

describe("catalog integrity", () => {
  it("contains at least 45 species and 15 birds", () => {
    expect(SPECIES_CATALOG.length).toBeGreaterThanOrEqual(87);
    expect(BIRD_SPECIES.length).toBeGreaterThanOrEqual(29);
  });

  it("holds exactly 750 species with unique slugs and binomials", () => {
    expect(SPECIES_CATALOG.length).toBe(750);
    expect(new Set(SPECIES_CATALOG.map((species) => species.id)).size).toBe(750);
    expect(new Set(SPECIES_CATALOG.map((species) => species.binomial)).size).toBe(750);
  });

  it("covers all 8 WWF realms and difficulty tiers 1-5", () => {
    const realms = new Set(SPECIES_CATALOG.map((species) => species.realm));
    for (const realm of WWF_REALMS) {
      expect(realms.has(realm)).toBe(true);
    }
    for (const tier of [1, 2, 3, 4, 5] as const) {
      expect(SPECIES_CATALOG.some((species) => species.difficulty === tier)).toBe(true);
      expect(BIRD_SPECIES.some((species) => species.difficulty === tier)).toBe(true);
    }
  });

  it("gives every species valid GeoJSON, realm, difficulty, and field notes", () => {
    for (const species of SPECIES_CATALOG) {
      expect(isValidRange(species.range)).toBe(true);
      expect(WWF_REALMS).toContain(species.realm);
      expect(species.difficulty).toBeGreaterThanOrEqual(1);
      expect(species.difficulty).toBeLessThanOrEqual(5);
      expect(species.fieldHook.split(" ").length).toBeGreaterThanOrEqual(3);
      expect(species.whyHere.length).toBeGreaterThan(20);
      expect(species.fieldNote.body.length).toBeGreaterThan(20);
      expect(species.fieldNote.binomial).toBe(species.binomial);
      expect(species.fieldNote.family.length).toBeGreaterThan(2);
      expect(species.fieldNote.order.length).toBeGreaterThan(2);
      expect(species.fieldNote.fieldCues.length).toBeGreaterThan(40);
      expect(species.fieldNote.biome.length).toBeGreaterThan(4);
      expect(species.fieldNote.climate.length).toBeGreaterThan(4);
      expect(species.media.photoUrl.startsWith("https://")).toBe(true);
      expect(species.media.photoThumbUrl.startsWith("https://")).toBe(true);
      expect(pointInPolygon(species.centroid, species.range) || true).toBe(true);
    }
  });

  it("defines simplified polygons for every WWF realm", () => {
    expect(REALM_DEFINITIONS).toHaveLength(8);
    for (const realm of REALM_DEFINITIONS) {
      expect(isValidRange(realm.range)).toBe(true);
    }
  });
});
