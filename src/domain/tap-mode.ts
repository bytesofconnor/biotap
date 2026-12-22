export const MOBILE_CONFIRM_BREAKPOINT = 768;

export function defaultTapToConfirm(viewportWidth: number): boolean {
  return viewportWidth < MOBILE_CONFIRM_BREAKPOINT;
}

export function resolveTapToConfirm(stored: boolean | null, viewportWidth: number): boolean {
  if (stored === true || stored === false) return stored;
  return defaultTapToConfirm(viewportWidth);
}
