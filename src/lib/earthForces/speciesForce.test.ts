import { describe, expect, it } from "vitest";
import { getSpecies } from "@/data";
import { EARTH_FORCE_FEATURES, forceCalloutCopy, primaryForceForSpecies } from "./speciesForce";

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

  it("formats warm currents without duplicating Current", () => {
    const kuroshio = EARTH_FORCE_FEATURES.find((feature) => feature.id === "kuroshio-current");
    expect(kuroshio?.displayName).toBe("Kuroshio Warm Current");
    const gulf = EARTH_FORCE_FEATURES.find((feature) => feature.id === "gulf-stream-north-atlantic-drift");
    expect(gulf?.displayName).toBe("Gulf Stream / North Atlantic Drift");
  });

  it("formats cold currents without duplicating Current", () => {
    const humboldt = EARTH_FORCE_FEATURES.find((feature) => feature.id === "humboldt-current");
    expect(humboldt?.displayName).toBe("Humboldt Cold Current");
    const california = EARTH_FORCE_FEATURES.find((feature) => feature.id === "california-current");
    expect(california?.displayName).toBe("California Cold Current");
  });

  it("explains the Earth force feature instead of the species bio when a summary exists", () => {
    const species = getSpecies("whale-shark");
    expect(species).toBeTruthy();
    const force = primaryForceForSpecies(species!);
    expect(force?.id).toBe("kuroshio-current");
    const copy = forceCalloutCopy(species!);
    expect(copy.name).toBe("Kuroshio Warm Current");
    expect(copy.explanation).toMatch(/Black Current|warm tropical water/i);
    expect(copy.explanation).not.toMatch(/largest living fish/i);
  });
});
