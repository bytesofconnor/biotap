import { describe, expect, it } from "vitest";
import { BIRD_SPECIES, SPECIES_CATALOG } from "./species";
import { WAVE5_SKIPPED_DUPLICATES } from "./wave5";
import { WWF_REALMS } from "@/domain/types";

describe("wave 5 species merge", () => {
  it("skips the welwitschia duplicate and lands on 99 species and 35 birds", () => {
    expect(WAVE5_SKIPPED_DUPLICATES).toEqual(["welwitschia"]);
    expect(SPECIES_CATALOG).toHaveLength(99);
    expect(BIRD_SPECIES.length).toBe(35);
    expect(new Set(SPECIES_CATALOG.map((species) => species.id)).size).toBe(99);
    expect(SPECIES_CATALOG.some((species) => species.id === "galapagos-penguin")).toBe(true);
    expect(SPECIES_CATALOG.some((species) => species.id === "maleo")).toBe(true);
    expect(SPECIES_CATALOG.filter((species) => species.id === "welwitschia")).toHaveLength(1);
  });

  it("keeps every realm on the catalog enum", () => {
    expect(SPECIES_CATALOG.every((species) => WWF_REALMS.includes(species.realm))).toBe(true);
  });
});
