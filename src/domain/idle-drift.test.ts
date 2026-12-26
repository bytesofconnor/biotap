import { describe, expect, it } from "vitest";
import {
  IDLE_DRIFT_DEG_PER_MS,
  cappedFrameDelta,
  idleDriftLongitude,
  shouldIdleDrift,
} from "./idle-drift";

describe("idle globe drift", () => {
  it("caps frame delta so a background tab cannot jump the camera", () => {
    expect(cappedFrameDelta(1000, 984)).toBe(16);
    expect(cappedFrameDelta(5000, 1000)).toBe(32);
    expect(cappedFrameDelta(10, 20)).toBe(0);
  });

  it("advances longitude gently and wraps the antimeridian", () => {
    expect(idleDriftLongitude(10, 1000)).toBeCloseTo(10 + 1000 * IDLE_DRIFT_DEG_PER_MS);
    expect(idleDriftLongitude(179.9, 100)).toBeLessThan(0);
  });

  it("pauses play-mode drift after the first user gesture or a reveal", () => {
    expect(
      shouldIdleDrift({ idleDrift: true, autoRotate: false, paused: false, revealed: false }),
    ).toBe(true);
    expect(
      shouldIdleDrift({ idleDrift: true, autoRotate: false, paused: true, revealed: false }),
    ).toBe(false);
    expect(
      shouldIdleDrift({ idleDrift: true, autoRotate: false, paused: false, revealed: true }),
    ).toBe(false);
    expect(
      shouldIdleDrift({ idleDrift: false, autoRotate: true, paused: true, revealed: false }),
    ).toBe(true);
  });

  it("stops idle drift and auto-rotate when the player prefers reduced motion", () => {
    expect(
      shouldIdleDrift({
        idleDrift: true,
        autoRotate: false,
        paused: false,
        revealed: false,
        reducedMotion: true,
      }),
    ).toBe(false);
    expect(
      shouldIdleDrift({
        idleDrift: false,
        autoRotate: true,
        paused: false,
        revealed: false,
        reducedMotion: true,
      }),
    ).toBe(false);
  });
});
