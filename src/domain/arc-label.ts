export type ScreenPoint = {
  x: number;
  y: number;
};

export type LabelBounds = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

export function chooseArcLabelIndex(screens: ScreenPoint[], bounds: LabelBounds): number | null {
  const visible = screens
    .map((point, index) => ({ point, index }))
    .filter(
      ({ point }) =>
        point.x >= bounds.minX &&
        point.x <= bounds.maxX &&
        point.y >= bounds.minY &&
        point.y <= bounds.maxY,
    );

  if (visible.length === 0) return null;

  // Prefer the point nearest the middle of the readable band so the badge stays
  // on the gold arc and off the HUD, limb, and score panel.
  const targetY = (bounds.minY + bounds.maxY) / 2;
  let best = visible[0]!;
  for (const candidate of visible) {
    if (Math.abs(candidate.point.y - targetY) < Math.abs(best.point.y - targetY)) {
      best = candidate;
    }
  }
  return best.index;
}
