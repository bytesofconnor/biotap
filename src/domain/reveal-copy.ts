export function naturalistOneLiner(percent: number): string {
  if (percent >= 100) return "Field-journal perfection — right inside the native range.";
  if (percent >= 80) return "Sharp ecological eye — practically in the canopy.";
  if (percent >= 50) return "Warm biome instincts — a quick ridge hop away.";
  if (percent >= 25) return "Right realm, different niche — check the Earth Forces.";
  return "Wrong continent, great expedition — read the clues below.";
}

export function multiplierMathCopy(
  percent: number,
  multiplier: number,
  points: number,
  hintPenalty = 0,
): string {
  if (hintPenalty <= 0) return `${percent}% × ${multiplier} = +${points} pts`;
  const hintLabel = hintPenalty >= 25 ? "25 hints" : "10 hint";
  return `${percent}% × ${multiplier} − ${hintLabel} = +${points} pts`;
}

export function shareEmojiForPercent(percent: number): string {
  if (percent >= 100) return "🎯";
  if (percent >= 80) return "🌿";
  if (percent >= 70) return "🧭";
  return "🗺️";
}
