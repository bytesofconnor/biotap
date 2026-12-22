import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import {
  isCleanRangeGeometry,
  rangeGeometryIssues,
  repairRange,
  repairRing,
  ringSelfIntersects,
} from "../range-geometry";

describe("range geometry validation", () => {
  it("detects a figure-8 ring and repairs it into a simple polygon", () => {
    const bowtie: Array<[number, number]> = [
      [0, 0],
      [2, 2],
      [0, 2],
      [2, 0],
      [0, 0],
    ];
    expect(ringSelfIntersects(bowtie)).toBe(true);
    const repaired = repairRing(bowtie);
    expect(ringSelfIntersects(repaired)).toBe(false);
    expect(repaired[0]).toEqual(repaired[repaired.length - 1]);
  });

  it("keeps every catalog species polygon closed, bounded, simple, and non-zero", () => {
    expect(SPECIES_CATALOG).toHaveLength(50);
    for (const species of SPECIES_CATALOG) {
      const issues = rangeGeometryIssues(species.range);
      expect(issues, `${species.id}: ${issues.map((issue) => issue.reason).join("; ")}`).toEqual([]);
      expect(isCleanRangeGeometry(species.range)).toBe(true);
    }
  });

  it("repairs any authored catalog range that still self-intersects", () => {
    for (const species of SPECIES_CATALOG) {
      expect(isCleanRangeGeometry(repairRange(species.range))).toBe(true);
    }
  });
});
