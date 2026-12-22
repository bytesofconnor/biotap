import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import { isValidRange, pointInPolygon } from "./geo";
import {
  isDegenerateRange,
  isOrganicRange,
  outlineToRange,
  rangeCrossesAntimeridian,
  rangeVertexCount,
  splitRangeAtAntimeridian,
} from "./range-shape";

describe("antimeridian splitting", () => {
  it("splits a ring that jumps across the date line", () => {
    const crossing = outlineToRange(
      [
        [
          [170, 10],
          [179, 12],
          [-179, 12],
          [-170, 10],
          [-172, 6],
          [172, 6],
        ],
      ],
      0,
    );
    const split = splitRangeAtAntimeridian(crossing);
    expect(rangeCrossesAntimeridian(split)).toBe(false);
    expect(isValidRange(split)).toBe(true);
  });
});

describe("catalog ranges", () => {
  it("keeps every species range valid, organic, and free of antimeridian seams", () => {
    for (const species of SPECIES_CATALOG) {
      expect(isValidRange(species.range)).toBe(true);
      expect(isDegenerateRange(species.range)).toBe(false);
      expect(rangeCrossesAntimeridian(species.range)).toBe(false);
      expect(isOrganicRange(species.range, species.microEndemic)).toBe(true);
      expect(rangeVertexCount(species.range)).toBeGreaterThanOrEqual(species.microEndemic ? 8 : 12);
      expect(pointInPolygon(species.centroid, species.range)).toBe(true);
    }
  });

  it("gives the polar bear a multi-part coastal range rather than a polar disk", () => {
    const polarBear = SPECIES_CATALOG.find((species) => species.id === "polar-bear");
    expect(polarBear?.range.type).toBe("MultiPolygon");
    expect(pointInPolygon({ lng: 0, lat: 89.5 }, polarBear!.range)).toBe(false);
  });
});
