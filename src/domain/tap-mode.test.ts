import { describe, expect, it } from "vitest";
import { defaultTapToConfirm, resolveTapToConfirm } from "./tap-mode";

describe("tap mode defaults", () => {
  it("defaults Confirm Pin on viewports narrower than 768px", () => {
    expect(defaultTapToConfirm(390)).toBe(true);
    expect(defaultTapToConfirm(767)).toBe(true);
  });

  it("defaults Instant Tap on desktop widths", () => {
    expect(defaultTapToConfirm(768)).toBe(false);
    expect(defaultTapToConfirm(1440)).toBe(false);
  });

  it("honors a persisted player choice over the viewport default", () => {
    expect(resolveTapToConfirm(false, 390)).toBe(false);
    expect(resolveTapToConfirm(true, 1440)).toBe(true);
    expect(resolveTapToConfirm(null, 390)).toBe(true);
    expect(resolveTapToConfirm(null, 1440)).toBe(false);
  });
});
