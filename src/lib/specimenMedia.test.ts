import { describe, expect, it } from "vitest";
import { getSpecies } from "@/data";
import { SPECIMEN_CUTOUTS } from "@/data/specimenCutouts";
import {
  defaultSpecimenView,
  specimenPlateDerivedFromPhoto,
  specimenTogglePrimary,
} from "./specimenMedia";
import type { Species } from "@/domain/types";

describe("specimen media toggle policy", () => {
  it("keeps a 3D/Photo toggle when a model ships", () => {
    const polarBear = getSpecies("polar-bear");
    expect(polarBear.media.model3dUrl).toBeTruthy();
    expect(defaultSpecimenView(polarBear)).toBe("3d");
    expect(specimenTogglePrimary(polarBear)).toBe("3d");
    expect(specimenPlateDerivedFromPhoto(polarBear)).toBe(false);
  });

  it("defaults the four new 3D species to the model with a 3D/Photo toggle", () => {
    for (const id of ["bornean-orangutan", "california-condor", "galapagos-tortoise", "tuatara"] as const) {
      const species = getSpecies(id);
      expect(species.media.model3dUrl, id).toMatch(/^\/models\/.+\.glb$/);
      expect(species.media.cutoutUrl, id).toBeUndefined();
      expect(defaultSpecimenView(species), id).toBe("3d");
      expect(specimenTogglePrimary(species), id).toBe("3d");
    }
  });

  it("hides Plate/Photo when the cutout is derived from the catalog photo", () => {
    const hoatzin = getSpecies("hoatzin");
    expect(hoatzin.media.model3dUrl).toBeUndefined();
    expect(hoatzin.media.cutoutUrl).toBe("/cutouts/hoatzin.webp");
    expect(defaultSpecimenView(hoatzin)).toBe("plate");
    expect(specimenPlateDerivedFromPhoto(hoatzin)).toBe(true);
    expect(specimenTogglePrimary(hoatzin)).toBeNull();
  });

  it("defaults ambiguous cutout records to derived-from-photo", () => {
    const hoatzin = getSpecies("hoatzin");
    const record = SPECIMEN_CUTOUTS.hoatzin;
    expect(record?.sourcePhotoUrl).toBeUndefined();
    expect(record?.derivedFromPhoto).toBeUndefined();
    expect(specimenPlateDerivedFromPhoto(hoatzin)).toBe(true);
  });

  it("keeps Plate/Photo only when the plate names a different source image", () => {
    const hoatzin = getSpecies("hoatzin");
    const distinct: Species = {
      ...hoatzin,
      media: { ...hoatzin.media, photoUrl: "https://example.test/other-photo.jpg" },
    };
    const record = SPECIMEN_CUTOUTS.hoatzin!;
    const previous = { ...record };
    record.sourcePhotoUrl = "https://example.test/plate-source.jpg";
    try {
      expect(specimenPlateDerivedFromPhoto(distinct)).toBe(false);
      expect(specimenTogglePrimary(distinct)).toBe("plate");
    } finally {
      if (previous.sourcePhotoUrl) record.sourcePhotoUrl = previous.sourcePhotoUrl;
      else delete record.sourcePhotoUrl;
    }
  });
});
