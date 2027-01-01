import { statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import { WAVE350_RAW_SPECIES, WAVE350_SPECIES_IDS } from "./species-wave350";

const REQUIRED = [
  "id",
  "commonName",
  "binomial",
  "taxon",
  "realm",
  "difficulty",
  "fieldHook",
  "whyHere",
  "biomeCue",
  "conservation",
  "storyTitle",
] as const;

describe("wave 350 catalog integrity", () => {
  it("adds the verified wave without duplicate ids, names, or binomials", () => {
    expect(WAVE350_RAW_SPECIES.length).toBeGreaterThanOrEqual(190);
    expect(SPECIES_CATALOG.length).toBe(150 + WAVE350_RAW_SPECIES.length + 403);
    expect(new Set(SPECIES_CATALOG.map((species) => species.id)).size).toBe(SPECIES_CATALOG.length);
    expect(new Set(SPECIES_CATALOG.map((species) => species.commonName)).size).toBe(SPECIES_CATALOG.length);
    expect(new Set(SPECIES_CATALOG.map((species) => species.binomial)).size).toBe(SPECIES_CATALOG.length);
    expect(WAVE350_SPECIES_IDS.has("coast-redwood")).toBe(false);
    expect(WAVE350_SPECIES_IDS.has("wollemi-pine")).toBe(false);
    expect(WAVE350_SPECIES_IDS.has("giant-pacific-octopus")).toBe(false);
  });

  it("gives every catalog species the required fields and a specimen plate or model", () => {
    for (const species of SPECIES_CATALOG) {
      for (const field of REQUIRED) {
        expect(species[field], `${species.id} ${field}`).toBeTruthy();
      }
      expect(species.fieldNote.family.length, `${species.id} family`).toBeGreaterThan(2);
      expect(species.fieldNote.order.length, `${species.id} order`).toBeGreaterThan(2);
      expect(species.fieldNote.habitat.length, `${species.id} habitat`).toBeGreaterThan(4);
      expect(species.fieldNote.body.length, `${species.id} body`).toBeGreaterThan(40);
      expect(species.whyHere.length, `${species.id} whyHere`).toBeGreaterThan(40);
      expect(species.media.photoUrl, `${species.id} photo`).toMatch(/^https:\/\//);
      expect(Boolean(species.media.model3dUrl || species.media.cutoutUrl), `${species.id} specimen`).toBe(true);
      if (species.media.cutoutUrl) {
        const diskPath = join(process.cwd(), "public", species.media.cutoutUrl);
        expect(statSync(diskPath).size, `${species.id} cutout`).toBeGreaterThan(8 * 1024);
      }
    }
  });
});
