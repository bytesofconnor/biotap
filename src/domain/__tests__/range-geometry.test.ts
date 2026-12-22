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
  it("untwists a self-crossing bay without dropping the bay", () => {
    const bay: Array<[number, number]> = [
      [0, 4],
      [4, 4],
      [4, 0],
      [3, 0],
      [3, 3],
      [1, 3],
      [1, -1],
      [2, -1],
      [2, 0],
      [0, 0],
      [0, 4],
    ];
    expect(ringSelfIntersects(bay)).toBe(true);
    const repaired = repairRing(bay);
    expect(ringSelfIntersects(repaired)).toBe(false);
    const lats = repaired.map((coord) => coord[1]);
    expect(Math.min(...lats)).toBeLessThanOrEqual(0);
  });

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
    expect(SPECIES_CATALOG.length).toBeGreaterThanOrEqual(87);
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
