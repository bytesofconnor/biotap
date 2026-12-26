export const IDLE_DRIFT_DEG_PER_MS = 0.0024;
export const HOME_SPIN_DEG_PER_MS = 0.008;
export const IDLE_DRIFT_DT_CAP_MS = 32;

export function cappedFrameDelta(now: number, last: number, capMs = IDLE_DRIFT_DT_CAP_MS): number {
  if (!Number.isFinite(now) || !Number.isFinite(last)) return 0;
  return Math.min(capMs, Math.max(0, now - last));
}

export function idleDriftLongitude(
  lng: number,
  dtMs: number,
  degPerMs = IDLE_DRIFT_DEG_PER_MS,
): number {
  const next = lng + dtMs * degPerMs;
  if (next > 180) return next - 360;
  if (next < -180) return next + 360;
  return next;
}

export function shouldIdleDrift(options: {
  idleDrift: boolean;
  autoRotate: boolean;
  paused: boolean;
  revealed: boolean;
  reducedMotion?: boolean;
}): boolean {
  if (options.reducedMotion) return false;
  if (options.autoRotate) return true;
  return options.idleDrift && !options.paused && !options.revealed;
}
