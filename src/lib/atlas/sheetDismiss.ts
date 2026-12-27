export const SHEET_DISMISS_DISTANCE_PX = 90;
export const SHEET_DISMISS_FLICK_PX = 48;
export const SHEET_DISMISS_FLICK_VELOCITY = 0.55;
export const SHEET_DISMISS_VERTICAL_RATIO = 1.5;

export function sheetDragOffset(dy: number): number {
  return Math.max(0, dy);
}

export function shouldDismissAtlasSheet(input: {
  dx: number;
  dy: number;
  velocityY: number;
}): boolean {
  if (input.dy <= 0) return false;
  if (input.dy <= Math.abs(input.dx) * SHEET_DISMISS_VERTICAL_RATIO) return false;
  if (input.dy > SHEET_DISMISS_DISTANCE_PX) return true;
  return input.dy > SHEET_DISMISS_FLICK_PX && input.velocityY >= SHEET_DISMISS_FLICK_VELOCITY;
}
