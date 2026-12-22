import { describe, expect, it } from "vitest";
import { buildStarfield } from "./starfield";

describe("buildStarfield", () => {
  it("is deterministic and stays within MapTap-like radius and density bounds", () => {
    const first = buildStarfield();
    const second = buildStarfield();
    expect(first).toEqual(second);
    expect(first).toHaveLength(168);
    for (const star of first) {
      expect(star.radius).toBeGreaterThanOrEqual(0.6);
      expect(star.radius).toBeLessThanOrEqual(1.4);
      expect(star.x).toBeGreaterThanOrEqual(0);
      expect(star.x).toBeLessThanOrEqual(1);
      expect(["cool", "warm"]).toContain(star.tint);
    }
  });
});
