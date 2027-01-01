import { statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import { SPECIMEN_CUTOUTS } from "./specimenCutouts";
import { WAVE750_RAW_SPECIES, WAVE750_SPECIES_IDS } from "./species-wave750";
import {
  defaultSpecimenView,
  specimenPlateDerivedFromPhoto,
  specimenTogglePrimary,
} from "@/lib/specimenMedia";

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

describe("wave 750 catalog integrity", () => {
  it("adds 403 verified cutout species and keeps unique ids, names, and binomials", () => {
    expect(WAVE750_RAW_SPECIES.length).toBe(403);
    expect(SPECIES_CATALOG.length).toBe(750);
    expect(new Set(SPECIES_CATALOG.map((species) => species.id)).size).toBe(SPECIES_CATALOG.length);
    expect(new Set(SPECIES_CATALOG.map((species) => species.commonName)).size).toBe(SPECIES_CATALOG.length);
    expect(new Set(SPECIES_CATALOG.map((species) => species.binomial)).size).toBe(SPECIES_CATALOG.length);
    expect(WAVE750_SPECIES_IDS.has("alligator-gar")).toBe(true);
    expect(WAVE750_SPECIES_IDS.has("african-rock-python")).toBe(false);
  });

  it("gives every new species required fields, a derived cutout plate, and a hidden Plate/Photo toggle", () => {
    for (const raw of WAVE750_RAW_SPECIES) {
      const species = SPECIES_CATALOG.find((entry) => entry.id === raw.id);
      expect(species, raw.id).toBeTruthy();
      if (!species) continue;
      for (const field of REQUIRED) {
        expect(species[field], `${species.id} ${field}`).toBeTruthy();
      }
      expect(species.fieldNote.family.length, `${species.id} family`).toBeGreaterThan(2);
      expect(species.fieldNote.order.length, `${species.id} order`).toBeGreaterThan(2);
      expect(species.media.cutoutUrl, `${species.id} cutout`).toBe(`/cutouts/${species.id}.webp`);
      const diskPath = join(process.cwd(), "public", "cutouts", `${species.id}.webp`);
      expect(statSync(diskPath).size, `${species.id} cutout`).toBeGreaterThan(8 * 1024);
      const record = SPECIMEN_CUTOUTS[species.id];
      expect(record?.derivedFromPhoto, species.id).toBe(true);
      expect(record?.sourcePhotoUrl, species.id).toBe(species.media.photoUrl);
      expect(defaultSpecimenView(species), species.id).toBe("plate");
      expect(specimenPlateDerivedFromPhoto(species), species.id).toBe(true);
      expect(specimenTogglePrimary(species), species.id).toBeNull();
    }
  });
});
