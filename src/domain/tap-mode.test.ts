import { describe, expect, it } from "vitest";
import { defaultTapToConfirm, resolveTapToConfirm, shouldIgnoreGuessTap } from "./tap-mode";

describe("tap mode defaults", () => {
  it("defaults one-tap placement on every viewport", () => {
    expect(defaultTapToConfirm()).toBe(false);
  });

  it("honors a persisted player choice over the one-tap default", () => {
    expect(resolveTapToConfirm(false)).toBe(false);
    expect(resolveTapToConfirm(true)).toBe(true);
    expect(resolveTapToConfirm(null)).toBe(false);
  });
});

describe("mis-tap guard windows", () => {
  it("ignores taps inside the post-drag guard window", () => {
    expect(
      shouldIgnoreGuessTap({
        now: 1_000,
        lastDragEndAt: 600,
        lastPinchEndAt: 0,
        dragGuardMs: 500,
        pinchGuardMs: 500,
      }),
    ).toBe(true);
    expect(
      shouldIgnoreGuessTap({
        now: 1_200,
        lastDragEndAt: 600,
        lastPinchEndAt: 0,
        dragGuardMs: 500,
        pinchGuardMs: 500,
      }),
    ).toBe(false);
  });

  it("ignores taps inside the post-pinch guard window", () => {
    expect(
      shouldIgnoreGuessTap({
        now: 2_000,
        lastDragEndAt: 0,
        lastPinchEndAt: 1_700,
        dragGuardMs: 500,
        pinchGuardMs: 500,
      }),
    ).toBe(true);
    expect(
      shouldIgnoreGuessTap({
        now: 2_000,
        lastDragEndAt: 0,
        lastPinchEndAt: 1_700,
        dragGuardMs: 500,
        pinchGuardMs: 0,
      }),
    ).toBe(false);
  });
});
