import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG, getSpecies } from "@/data";
import { driverForSpecies } from "./drivers";
import {
  EARTH_FORCE_FEATURES,
  forceCalloutCopy,
  primaryForceForSpecies,
  speciesForceCoverage,
} from "./speciesForce";

describe("species Earth Force focus", () => {
  it("maps the Galápagos marine iguana to the Humboldt Cold Current", () => {
    const species = getSpecies("marine-iguana");
    expect(species).toBeTruthy();
    const force = primaryForceForSpecies(species!);
    expect(force?.id).toBe("humboldt-current");
    const copy = forceCalloutCopy(species!);
    expect(copy.name).toBe("Humboldt Cold Current");
    expect(copy.featureSummary).toMatch(/Cold, nutrient-rich water reaches the equator here/);
    expect(copy.explanation).toMatch(/Galápagos|cold upwelling|cold, nutrient-rich/i);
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

  it("does not pin the cosmopolitan whale shark to the Kuroshio Warm Current", () => {
    const species = getSpecies("whale-shark");
    expect(species).toBeTruthy();
    expect(driverForSpecies(species!).driverId).toBe("equatorial-belt");
    expect(primaryForceForSpecies(species!)).toBeNull();
    const copy = forceCalloutCopy(species!);
    expect(copy.name).not.toMatch(/Kuroshio/i);
    expect(copy.explanation).toMatch(/tropical and warm temperate seas/i);
  });

  it("does not snap Arctic polar species to the California Cold Current", () => {
    for (const id of ["polar-bear", "arctic-fox", "snowy-owl", "narwhal", "walrus", "muskox", "beluga"]) {
      const species = getSpecies(id);
      expect(species, id).toBeTruthy();
      expect(primaryForceForSpecies(species!)?.id, id).not.toBe("california-current");
      expect(forceCalloutCopy(species!).name, id).not.toMatch(/California/i);
    }
  });

  it("does not explain Atlantic puffin or ocean sunfish with the warm Gulf Stream", () => {
    for (const id of ["atlantic-puffin", "ocean-sunfish"]) {
      const species = getSpecies(id)!;
      expect(primaryForceForSpecies(species)?.id).not.toBe("gulf-stream-north-atlantic-drift");
      expect(forceCalloutCopy(species).name).not.toMatch(/Gulf Stream/i);
    }
    expect(forceCalloutCopy(getSpecies("atlantic-puffin")!).explanation).toMatch(/cold North Atlantic|cold, fish-rich seas/i);
  });

  it("explains goitered gazelle habitat instead of the throat-swelling sentence", () => {
    const copy = forceCalloutCopy(getSpecies("goitered-gazelle")!);
    expect(primaryForceForSpecies(getSpecies("goitered-gazelle")!)).toBeNull();
    expect(copy.name).toMatch(/Rain Shadow/i);
    expect(copy.explanation).toMatch(/arid and semi-arid lands of Central Asia/);
    expect(copy.explanation).not.toMatch(/swelling on the male/);
    expect(copy.featureId).toBeNull();
  });

  it("keeps saiga on rain-shadow steppe copy instead of the Himalaya–Tibetan Arc", () => {
    const species = getSpecies("saiga-antelope")!;
    expect(primaryForceForSpecies(species)).toBeNull();
    const copy = forceCalloutCopy(species);
    expect(copy.name).toMatch(/Rain Shadow/i);
    expect(copy.explanation).toMatch(/dry Central Asian steppe|mountain chains of Asia/i);
    expect(copy.featureId).toBeNull();
  });

  it("keeps Welwitschia on the Benguela Cold Current with species-specific fog copy", () => {
    const copy = forceCalloutCopy(getSpecies("welwitschia")!);
    expect(copy.featureId).toBe("benguela-current");
    expect(copy.explanation).toMatch(/Benguela|fog/i);
  });

  it("reports catalog force-link coverage for all 150 species", () => {
    const coverage = speciesForceCoverage(SPECIES_CATALOG);
    expect(coverage.total).toBe(SPECIES_CATALOG.length);
    expect(coverage.whyHere).toBe(SPECIES_CATALOG.length);
    expect(coverage.linkedFeature + coverage.driverFallback).toBe(SPECIES_CATALOG.length);
    expect(coverage.linkedFeature).toBeGreaterThan(20);
  });
});
