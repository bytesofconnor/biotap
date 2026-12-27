import { describe, expect, it } from "vitest";
import { shouldDismissAtlasSheet, sheetDragOffset } from "./sheetDismiss";

describe("atlas sheet dismiss gesture", () => {
  it("requires a deliberate downward pull", () => {
    expect(shouldDismissAtlasSheet({ dx: 0, dy: 91, velocityY: 0.1 })).toBe(true);
    expect(shouldDismissAtlasSheet({ dx: 0, dy: 70, velocityY: 0.1 })).toBe(false);
    expect(shouldDismissAtlasSheet({ dx: 0, dy: 56, velocityY: 0.8 })).toBe(true);
  });

  it("ignores sideways or upward gestures", () => {
    expect(shouldDismissAtlasSheet({ dx: 80, dy: 100, velocityY: 1 })).toBe(false);
    expect(shouldDismissAtlasSheet({ dx: 0, dy: -120, velocityY: 1 })).toBe(false);
  });

  it("never translates the sheet upward while dragging", () => {
    expect(sheetDragOffset(-24)).toBe(0);
    expect(sheetDragOffset(36)).toBe(36);
  });
});
