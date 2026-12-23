import { describe, expect, it } from "vitest";
import { globeFillRatio, globeZoomForSize, revealCameraCenter } from "./framing";

describe("globe framing", () => {
  it("targets a monumental desktop play globe and a slightly smaller mobile globe", () => {
    expect(globeFillRatio(1440, 900, "play")).toBeGreaterThanOrEqual(0.72);
    expect(globeFillRatio(1440, 900, "play")).toBeLessThanOrEqual(0.8);
    expect(globeFillRatio(390, 844, "play")).toBeGreaterThanOrEqual(0.82);
    expect(globeFillRatio(390, 844, "play")).toBeLessThanOrEqual(0.92);
    expect(globeZoomForSize(1440, 900, "play")).toBeGreaterThan(2.2);
    expect(globeZoomForSize(390, 844, "play")).toBeGreaterThan(1.2);
    expect(globeZoomForSize(390, 844, "play")).toBeLessThan(2.0);
  });

  it("keeps polar reveal cameras off the pole so the globe stays readable", () => {
    const camera = revealCameraCenter(-40, 78);
    expect(camera.lat).toBeLessThanOrEqual(32);
    expect(camera.lat).toBeGreaterThan(20);
  });
});
