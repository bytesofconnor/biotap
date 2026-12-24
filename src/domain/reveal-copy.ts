export function naturalistOneLiner(percent: number): string {
  if (percent >= 90) return "Field-journal perfection — right inside the native range.";
  if (percent >= 70) return "Sharp ecological eye — practically in the canopy.";
  if (percent >= 45) return "Warm biome instincts — a quick ridge hop away.";
  if (percent >= 20) return "Right realm, different niche — check the Earth Forces.";
  return "A long expedition — read the habitat clues in the Field Note.";
}

const HABITAT_SENTENCE =
  /\b(range|ranges|live|lives|living|found|native|across|grows|grow|breed|breeds|nest|nests|occur|occurs|follow|follows|inhabit|endemic|limited to|restricted)\b/i;

/** Prefer a verified whyHere sentence that explains habitat, never a mid-word chop. */
export function speciesHabitatHook(whyHere: string): string {
  const sentences = whyHere
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);
  const habitat = sentences.find((sentence) => HABITAT_SENTENCE.test(sentence));
  return habitat ?? sentences[0] ?? whyHere.trim();
}

export function multiplierMathCopy(
  percent: number,
  multiplier: number,
  points: number,
  hintPenalty = 0,
): string {
  if (hintPenalty <= 0) return `${percent}% × ${multiplier} = +${points} pts`;
  const hintLabel = hintPenalty >= 25 ? "25 hint pts" : "10 hint pts";
  return `${percent}% × ${multiplier} − ${hintLabel} = +${points} pts`;
}

export function revealTakeaway(whyHere: string): string {
  const sentences = whyHere
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);
  const takeaway = sentences.slice(0, 2).join(" ");
  if (takeaway.length <= 168) return takeaway;
  const first = sentences[0] ?? takeaway;
  return first;
}

export function shareEmojiForPercent(percent: number): string {
  if (percent >= 100) return "🎯";
  if (percent >= 80) return "🌿";
  if (percent >= 70) return "🧭";
  return "🗺️";
}
