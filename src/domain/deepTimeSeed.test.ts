import { describe, expect, it } from "vitest";
import { buildDeepTimePuzzleSeedRows, buildDeepTimeSpeciesSeedRows } from "./deepTimeSeed";

describe("Deep Time Convex seed", () => {
  it("is deterministic and covers the archive window", () => {
    const species = buildDeepTimeSpeciesSeedRows();
    expect(species).toHaveLength(104);
    expect(species[0]?.sitesJson.length).toBeGreaterThan(10);
    const first = buildDeepTimePuzzleSeedRows("2027-01-01");
    const second = buildDeepTimePuzzleSeedRows("2027-01-01");
    expect(first).toEqual(second);
    expect(first).toHaveLength(45);
    expect(first.every((row) => row.speciesIds.length === 5)).toBe(true);
  });
});
