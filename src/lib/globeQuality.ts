export type DeviceTier = "low" | "balanced" | "high";

export type DeviceSignals = {
  coarsePointer: boolean;
  deviceMemory?: number;
  hardwareConcurrency?: number;
  devicePixelRatio?: number;
};

export const PIXEL_RATIO_CAP: Record<DeviceTier, number> = {
  low: 1.5,
  balanced: 1.75,
  high: 2,
};

export const FRAME_BUDGET_MS = 22;
export const FRAME_BUDGET_WINDOW = 30;
export const PIXEL_RATIO_STEP = 0.25;
export const PIXEL_RATIO_MIN = 1;
export const MAX_PIXEL_RATIO_STEPDOWNS = 2;

export function detectDeviceTier(signals: DeviceSignals): DeviceTier {
  const memory = signals.deviceMemory ?? 8;
  const cores = signals.hardwareConcurrency ?? 8;
  if (signals.coarsePointer && (memory <= 4 || cores <= 4)) return "low";
  if (signals.coarsePointer) return "balanced";
  return "high";
}

export function readDeviceSignals(): DeviceSignals {
  if (typeof window === "undefined") {
    return { coarsePointer: false, devicePixelRatio: 1 };
  }
  const nav = window.navigator as Navigator & { deviceMemory?: number };
  return {
    coarsePointer: window.matchMedia("(pointer: coarse)").matches,
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    devicePixelRatio: window.devicePixelRatio || 1,
  };
}

export function pixelRatioForTier(tier: DeviceTier, devicePixelRatio = 1): number {
  return Math.min(PIXEL_RATIO_CAP[tier], Math.max(PIXEL_RATIO_MIN, devicePixelRatio || 1));
}

export function tileCacheSizeForTier(tier: DeviceTier): number {
  return tier === "low" ? 48 : 96;
}

export function rollingFrameAverage(samples: number[]): number {
  if (samples.length === 0) return 0;
  return samples.reduce((sum, value) => sum + value, 0) / samples.length;
}

export class FrameBudgetGovernor {
  pixelRatio: number;
  stepDowns = 0;
  private samples: number[] = [];

  constructor(initialPixelRatio: number) {
    this.pixelRatio = initialPixelRatio;
  }

  record(frameMs: number, active: boolean): number | null {
    if (!active || !Number.isFinite(frameMs) || frameMs <= 0) return null;
    this.samples.push(frameMs);
    if (this.samples.length > FRAME_BUDGET_WINDOW) this.samples.shift();
    if (this.samples.length < FRAME_BUDGET_WINDOW) return null;
    if (rollingFrameAverage(this.samples) <= FRAME_BUDGET_MS) return null;
    if (this.stepDowns >= MAX_PIXEL_RATIO_STEPDOWNS || this.pixelRatio <= PIXEL_RATIO_MIN) {
      return null;
    }
    this.pixelRatio = Math.max(
      PIXEL_RATIO_MIN,
      Number((this.pixelRatio - PIXEL_RATIO_STEP).toFixed(2)),
    );
    this.stepDowns += 1;
    this.samples = [];
    return this.pixelRatio;
  }
}
