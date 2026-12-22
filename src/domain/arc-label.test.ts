import { describe, expect, it } from "vitest";
import { chooseArcLabelIndex } from "./arc-label";

describe("arc label placement", () => {
  it("picks the middle of the on-screen arc segment", () => {
    const screens = [
      { x: 40, y: 40 },
      { x: 200, y: 220 },
      { x: 260, y: 280 },
      { x: 320, y: 340 },
      { x: 380, y: 400 },
      { x: 900, y: 120 },
    ];
    const index = chooseArcLabelIndex(screens, {
      minX: 80,
      maxX: 700,
      minY: 160,
      maxY: 520,
    });
    // Readable band center is y=340, so the closest on-screen sample wins.
    expect(index).toBe(3);
    expect(screens[index ?? -1]).toEqual({ x: 320, y: 340 });
  });

  it("returns null when the whole arc is outside the readable frame", () => {
    expect(
      chooseArcLabelIndex(
        [
          { x: 10, y: 10 },
          { x: 20, y: 20 },
        ],
        { minX: 80, maxX: 400, minY: 160, maxY: 500 },
      ),
    ).toBeNull();
  });
});
