export const MOBILE_CONFIRM_BREAKPOINT = 768;
export const GUARD_TIMING_OPTIONS = [0, 300, 500, 800] as const;
export type GuardTimingMs = (typeof GUARD_TIMING_OPTIONS)[number];
export const DEFAULT_GUARD_MS: GuardTimingMs = 500;
export const DEFAULT_INERTIA = 0.7;

export function defaultTapToConfirm(): boolean {
  return false;
}

export function resolveTapToConfirm(stored: boolean | null): boolean {
  if (stored === true || stored === false) return stored;
  return false;
}

export function normalizeGuardMs(value: unknown): GuardTimingMs {
  return GUARD_TIMING_OPTIONS.includes(value as GuardTimingMs) ? (value as GuardTimingMs) : DEFAULT_GUARD_MS;
}

export function shouldIgnoreGuessTap(input: {
  now: number;
  lastDragEndAt: number;
  lastPinchEndAt: number;
  dragGuardMs: number;
  pinchGuardMs: number;
}): boolean {
  if (input.dragGuardMs > 0 && input.now - input.lastDragEndAt < input.dragGuardMs) return true;
  if (input.pinchGuardMs > 0 && input.now - input.lastPinchEndAt < input.pinchGuardMs) return true;
  return false;
}
