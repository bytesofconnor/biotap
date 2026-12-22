import { SYNTH_FIELD_SKETCH_CAPTION } from "@/data/verifiedBirdAudio";

export function maskedFieldRecordingCredit(options: {
  recordist?: string | null;
  license?: string | null;
}): string {
  if (options.recordist && options.license) {
    return `Field recording · ${options.recordist} (${options.license})`;
  }
  if (options.license) {
    return `Field recording · location hidden until reveal (${options.license})`;
  }
  return "Field recording · location hidden until reveal";
}

export function maskCreditLine(caption: string): string {
  if (caption === SYNTH_FIELD_SKETCH_CAPTION) return caption;
  const match = caption.match(/^Field recording · (.+) · (.+) \((.+)\)(.*)$/);
  if (!match) return caption;
  return `Field recording · ${match[1]} (${match[3]})`;
}

export function fieldRecordingCreditForReveal(
  _speciesId: string,
  revealed: boolean,
  playbackCaption?: string | null,
): string | null {
  if (!playbackCaption) return null;
  if (revealed) return playbackCaption;
  return maskCreditLine(playbackCaption);
}

export function creditLeaksLocation(credit: string, location?: string | null): boolean {
  if (!location) return false;
  const haystack = credit.toLowerCase();
  const needle = location.toLowerCase();
  if (haystack.includes(needle)) return true;
  return needle
    .split(/[,/]/)
    .map((part) => part.trim())
    .filter((part) => part.length >= 4)
    .some((part) => haystack.includes(part));
}
