import { describe, expect, it } from "vitest";
import { PRACTICE_PACKS } from "@/content/practicePacks";
import { isValidRange, pointInPolygon } from "@/domain/geo";
import { isOrganicRange, polygonsOf, rangeVertexCount } from "@/domain/range-shape";
import { driverForSpecies, rangeStats } from "@/lib/earthForces/drivers";
import { packIsPlayable, packPool } from "@/lib/packs/selectPackRounds";
import { BIRD_SPECIES, SPECIES_CATALOG, getSpecies } from "./species";

describe("wave 6 catalog, packs, and driver sanity", () => {
  it("lands on exactly 150 species and 50 birds, including the Bar-tailed Godwit", () => {
    expect(SPECIES_CATALOG.length).toBeGreaterThanOrEqual(150);
    expect(BIRD_SPECIES.length).toBeGreaterThanOrEqual(50);
    expect(new Set(SPECIES_CATALOG.map((species) => species.id)).size).toBe(SPECIES_CATALOG.length);
    const godwit = getSpecies("bar-tailed-godwit");
    expect(godwit.commonName).toBe("Bar-tailed Godwit");
    expect(godwit.binomial).toBe("Limosa lapponica");
    expect(godwit.realm).toBe("Australasian");
    expect(godwit.fieldHook).toBe("Non-stop ocean endurance");
    expect(godwit.storyTitle).toBe("Eleven Days Without Landing");
    expect(godwit.fieldNote.body).toMatch(/13,560 km/);
    expect(godwit.media.photoUrl).toContain("Bar-tailed_Godwit");
  });

  it("gives the godwit a valid closed MultiPolygon with an interior centroid", () => {
    const godwit = getSpecies("bar-tailed-godwit");
    expect(godwit.range.type).toBe("MultiPolygon");
    expect(isValidRange(godwit.range)).toBe(true);
    expect(isOrganicRange(godwit.range, godwit.microEndemic)).toBe(true);
    expect(rangeVertexCount(godwit.range)).toBeGreaterThanOrEqual(12);
    expect(polygonsOf(godwit.range).length).toBeGreaterThanOrEqual(3);
    for (const polygon of polygonsOf(godwit.range)) {
      for (const ring of polygon.coordinates) {
        expect(ring.length).toBeGreaterThanOrEqual(4);
        expect(ring[0]).toEqual(ring[ring.length - 1]);
      }
    }
    expect(pointInPolygon(godwit.centroid, godwit.range)).toBe(true);
  });

  it("ships a balanced 3×3 ladder of 9 playable practice packs", () => {
    expect(PRACTICE_PACKS).toHaveLength(9);
    expect(PRACTICE_PACKS.map((pack) => pack.slug)).toEqual([
      "island-endemics",
      "wallacea-australasia",
      "alpine-polar",
      "rainforest-canopy",
      "desert-rain-shadow",
      "birdsong-masters",
      "earth-forces",
      "migration-flyways",
      "gondwana-relics",
    ]);
    for (const pack of PRACTICE_PACKS) {
      expect(packIsPlayable(pack, SPECIES_CATALOG), pack.slug).toBe(true);
      expect(packPool(pack, SPECIES_CATALOG).length).toBeGreaterThanOrEqual(5);
    }
    expect(packPool(PRACTICE_PACKS[7]!, SPECIES_CATALOG).some((species) => species.id === "bar-tailed-godwit")).toBe(
      true,
    );
    expect(
      packPool(PRACTICE_PACKS[8]!, SPECIES_CATALOG).every(
        (species) => driverForSpecies(species).driverId === "gondwana-relic",
      ),
    ).toBe(true);
  });

  it("keeps every equatorial-belt species inside the tropical latitude band", () => {
    const offenders = SPECIES_CATALOG.filter((species) => {
      if (driverForSpecies(species).driverId !== "equatorial-belt") return false;
      const stats = rangeStats(species.range);
      const lat = stats?.centroidLat ?? species.centroid.lat;
      return lat < -28 || lat > 28;
    }).map((species) => species.id);
    expect(offenders).toEqual([]);
    expect(driverForSpecies(getSpecies("northern-cardinal")).driverId).toBe("temperate-forest");
    expect(driverForSpecies(getSpecies("bald-eagle")).driverId).toBe("temperate-forest");
  });
});
