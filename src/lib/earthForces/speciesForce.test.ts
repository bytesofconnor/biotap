import { describe, expect, it } from "vitest";
import { getSpecies } from "@/data";
import { forceCalloutCopy, primaryForceForSpecies } from "./speciesForce";

describe("species Earth Force focus", () => {
  it("maps the Galápagos marine iguana to the Humboldt Cold Current", () => {
    const species = getSpecies("marine-iguana");
    expect(species).toBeTruthy();
    const force = primaryForceForSpecies(species!);
    expect(force?.id).toBe("humboldt-current");
    const copy = forceCalloutCopy(species!);
    expect(copy.name).toBe("Humboldt Cold Current");
    expect(copy.explanation).toMatch(/Cold, nutrient-rich water reaches the equator here/);
  });
});
