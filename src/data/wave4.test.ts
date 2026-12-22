import { describe, expect, it } from "vitest";
import { BIRD_SPECIES, SPECIES_CATALOG } from "./species";
import { WAVE4_SKIPPED_DUPLICATES } from "./wave4";
import { WWF_REALMS } from "@/domain/types";
import { normalizeRealm } from "./realms-normalize";

describe("wave 4 species merge", () => {
  it("skips true duplicates and lands on the expanded catalog count", () => {
    expect(WAVE4_SKIPPED_DUPLICATES).toHaveLength(13);
    expect(SPECIES_CATALOG.length).toBeGreaterThanOrEqual(87);
    expect(BIRD_SPECIES.length).toBeGreaterThanOrEqual(29);
    expect(new Set(SPECIES_CATALOG.map((species) => species.id)).size).toBe(SPECIES_CATALOG.length);
  });

  it("normalizes short realm spellings onto the catalog enum", () => {
    expect(normalizeRealm("Afrotropic")).toBe("Afrotropical");
    expect(normalizeRealm("Neotropic")).toBe("Neotropical");
    expect(normalizeRealm("Australasia")).toBe("Australasian");
    expect(normalizeRealm("Oceania")).toBe("Oceanic");
    expect(SPECIES_CATALOG.every((species) => WWF_REALMS.includes(species.realm))).toBe(true);
  });
});
