import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import { PHOTO_FRAMING } from "@/data/photoFraming";
import {
  PHOTO_FIT_MISMATCH,
  coverCropFraction,
  photoAspect,
  photoFitForPlate,
  photoFramingFor,
  photoMismatch,
  photoObjectPosition,
  binderPhotoPosition,
} from "./photoFraming";

const PLATES = [
  { name: "mobile dossier 390", width: 362, height: 445 },
  { name: "compact dossier 360", width: 332, height: 341 },
  { name: "desktop dock 4/3", width: 307, height: 231 },
  { name: "story card 4/3", width: 320, height: 240 },
] as const;

describe("species photo framing", () => {
  it("records a focal point and card-thumb size for every catalog species", () => {
    expect(Object.keys(PHOTO_FRAMING)).toHaveLength(SPECIES_CATALOG.length);
    for (const species of SPECIES_CATALOG) {
      const framing = PHOTO_FRAMING[species.id];
      expect(framing, species.id).toBeTruthy();
      expect(framing.width, species.id).toBeGreaterThan(200);
      expect(framing.height, species.id).toBeGreaterThan(200);
      expect(framing.focusX, species.id).toBeGreaterThanOrEqual(0);
      expect(framing.focusX, species.id).toBeLessThanOrEqual(100);
      expect(framing.focusY, species.id).toBeGreaterThanOrEqual(0);
      expect(framing.focusY, species.id).toBeLessThanOrEqual(100);
      expect(photoObjectPosition(species.id)).toMatch(/^\d+% \d+%$/);
    }
  });

  it("contains rather than cover-crops when a plate would hide defining features", () => {
    for (const species of SPECIES_CATALOG) {
      const photoRatio = photoAspect(photoFramingFor(species.id));
      for (const plate of PLATES) {
        const plateRatio = plate.width / plate.height;
        const fit = photoFitForPlate(species.id, plate.width, plate.height);
        const mismatch = photoMismatch(photoRatio, plateRatio);
        if (mismatch > PHOTO_FIT_MISMATCH) {
          expect(fit, `${species.id} ${plate.name}`).toBe("contain");
        } else {
          expect(fit, `${species.id} ${plate.name}`).toBe("cover");
          expect(coverCropFraction(photoRatio, plateRatio), `${species.id} ${plate.name}`).toBeLessThanOrEqual(0.16);
        }
      }
    }
  });

  it("keeps tall portrait birds and wide landscape outliers fully in frame on the mobile dossier", () => {
    for (const id of ["emperor-penguin", "philippine-eagle", "indian-peafowl", "hoatzin", "stellers-sea-eagle", "pygmy-hippopotamus", "olm", "weddell-seal"]) {
      expect(photoFitForPlate(id, 362, 445), id).toBe("contain");
    }
  });

  it("upgrades replaced mobile-fit portraits to full-bleed cover on the 390 dossier plate", () => {
    for (const id of ["shoebill", "red-kangaroo", "rhinoceros-hornbill", "toco-toucan", "tasmanian-devil"]) {
      const framing = photoFramingFor(id);
      const aspect = photoAspect(framing);
      expect(aspect, id).toBeGreaterThanOrEqual(0.689);
      expect(aspect, id).toBeLessThanOrEqual(0.96);
      expect(photoFitForPlate(id, 362, 445), id).toBe("cover");
    }
    // Portrait maned wolf is closer to 4:5 than the old landscape, but still safely contained.
    expect(photoAspect(photoFramingFor("maned-wolf"))).toBeLessThan(0.7);
    expect(photoFitForPlate("maned-wolf", 362, 445)).toBe("contain");
  });

  it("clamps portrait binder crops toward heads while keeping landscape focal points", () => {
    expect(binderPhotoPosition("emperor-penguin")).toBe("50% 28%");
    expect(binderPhotoPosition("snowy-owl")).toBe("50% 45%");
    expect(binderPhotoPosition("bald-eagle")).toBe("50% 45%");
    expect(binderPhotoPosition("atlantic-puffin")).toBe("50% 45%");
  });
});
