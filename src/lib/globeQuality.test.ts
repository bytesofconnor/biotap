import { describe, expect, it } from "vitest";
import {
  FrameBudgetGovernor,
  detectDeviceTier,
  pixelRatioForTier,
  rollingFrameAverage,
  tileCacheSizeForTier,
} from "./globeQuality";

describe("detectDeviceTier", () => {
  it("marks coarse low-memory or low-core devices as low", () => {
    expect(detectDeviceTier({ coarsePointer: true, deviceMemory: 4, hardwareConcurrency: 8 })).toBe(
      "low",
    );
    expect(detectDeviceTier({ coarsePointer: true, deviceMemory: 8, hardwareConcurrency: 4 })).toBe(
      "low",
    );
  });

  it("marks other coarse/mobile devices as balanced", () => {
    expect(detectDeviceTier({ coarsePointer: true, deviceMemory: 8, hardwareConcurrency: 8 })).toBe(
      "balanced",
    );
  });

  it("marks desktop pointers as high", () => {
    expect(detectDeviceTier({ coarsePointer: false, deviceMemory: 2, hardwareConcurrency: 2 })).toBe(
      "high",
    );
  });
});

describe("pixel ratio and tile cache", () => {
  it("caps pixelRatio by tier without exceeding the device ratio", () => {
    expect(pixelRatioForTier("low", 3)).toBe(1.5);
    expect(pixelRatioForTier("balanced", 3)).toBe(1.75);
    expect(pixelRatioForTier("high", 3)).toBe(2);
    expect(pixelRatioForTier("high", 1)).toBe(1);
  });

  it("uses a smaller tile cache on low-tier devices", () => {
    expect(tileCacheSizeForTier("low")).toBe(48);
    expect(tileCacheSizeForTier("balanced")).toBe(96);
    expect(tileCacheSizeForTier("high")).toBe(96);
  });
});

describe("FrameBudgetGovernor", () => {
  it("steps pixelRatio down by 0.25 after 30 slow frames, at most twice", () => {
    const governor = new FrameBudgetGovernor(2);
    for (let i = 0; i < 29; i++) {
      expect(governor.record(24, true)).toBeNull();
    }
    expect(governor.record(24, true)).toBe(1.75);
    for (let i = 0; i < 30; i++) governor.record(24, true);
    expect(governor.pixelRatio).toBe(1.5);
    expect(governor.stepDowns).toBe(2);
    for (let i = 0; i < 30; i++) {
      expect(governor.record(30, true)).toBeNull();
    }
    expect(governor.pixelRatio).toBe(1.5);
  });

  it("ignores idle frames and stays above the 1.0 floor", () => {
    const governor = new FrameBudgetGovernor(1.5);
    for (let i = 0; i < 30; i++) {
      expect(governor.record(40, false)).toBeNull();
    }
    expect(governor.pixelRatio).toBe(1.5);
    for (let i = 0; i < 30; i++) governor.record(40, true);
    expect(governor.pixelRatio).toBe(1.25);
    for (let i = 0; i < 30; i++) governor.record(40, true);
    expect(governor.pixelRatio).toBe(1);
  });

  it("averages the rolling window", () => {
    expect(rollingFrameAverage([20, 24, 22])).toBe(22);
  });
});
