import { describe, expect, it } from "vitest";
import { SPECIES_BY_ID } from "@/data";
import { defaultTransectView, transectCutoutUrl, transectTogglePrimary } from "./transectMedia";
import type { Species } from "@/domain/types";

function withCutout(species: Species, cutoutUrl: string): Species {
  return {
    ...species,
    media: { ...species.media, cutoutUrl },
  } as Species;
}

describe("transect specimen media priority", () => {
  it("defaults 3D species to the model and keeps Photo as the secondary toggle", () => {
    const beluga = SPECIES_BY_ID.beluga!;
    expect(beluga.media.model3dUrl).toMatch(/^\/models\/beluga\./);
    expect(defaultTransectView(beluga)).toBe("3d");
    expect(transectTogglePrimary(beluga)).toBe("3d");
    expect(transectCutoutUrl(beluga)).toBeNull();
  });

  it("defaults a cutout-only species to the uncropped plate", () => {
    const monk = SPECIES_BY_ID["hawaiian-monk-seal"]!;
    expect(monk.media.model3dUrl).toBeUndefined();
    const plated = withCutout(monk, "/cutouts/hawaiian-monk-seal.webp");
    expect(transectCutoutUrl(plated)).toBe("/cutouts/hawaiian-monk-seal.webp");
    expect(defaultTransectView(plated)).toBe("plate");
    expect(transectTogglePrimary(plated)).toBe("plate");
  });

  it("falls back to the habitat photo when neither a model nor a cutout is shipped", () => {
    const monk = SPECIES_BY_ID["hawaiian-monk-seal"]!;
    expect(defaultTransectView(monk)).toBe("photo");
    expect(transectTogglePrimary(monk)).toBeNull();
  });
});
