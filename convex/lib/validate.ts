export const PLAYER_KEY_MAX = 128;
export const SPECIES_ID_MAX = 80;
export const DISPLAY_NAME_MAX = 32;
export const GROUP_NAME_MAX = 40;
export const GOOGLE_ID_MAX = 128;
export const DATE_KEY_MAX = 10;
export const COMPLETED_AT_MAX = 40;
export const GUESSES_JSON_MAX = 16_000;
export const DAILY_MAX_SCORE = 1000;
export const ROUND_COUNT = 5;
export const CLAIM_RUNS_MAX = 60;
export const CLAIM_ATLAS_MAX = 200;

export const PLAYER_KEY_PATTERN = /^[A-Za-z0-9._:-]+$/;
export const SPECIES_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
export const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;

export function assertPlayerKey(playerKey: string): string {
  const cleaned = playerKey.trim();
  if (cleaned.length < 1 || cleaned.length > PLAYER_KEY_MAX || !PLAYER_KEY_PATTERN.test(cleaned)) {
    throw new Error("Invalid playerKey");
  }
  return cleaned;
}

export function assertOptionalPlayerKey(playerKey: string | undefined): string | undefined {
  if (playerKey == null) return undefined;
  return assertPlayerKey(playerKey);
}

export function assertSpeciesId(speciesId: string): string {
  const cleaned = speciesId.trim();
  if (cleaned.length < 1 || cleaned.length > SPECIES_ID_MAX || !SPECIES_ID_PATTERN.test(cleaned)) {
    throw new Error("Invalid speciesId");
  }
  return cleaned;
}

export function assertDateKey(dateKey: string): string {
  const cleaned = dateKey.trim();
  const match = DATE_KEY_PATTERN.exec(cleaned);
  if (!match) throw new Error("Invalid dateKey");
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
    throw new Error("Invalid dateKey");
  }
  return cleaned;
}

export function assertIsoTimestamp(value: string, label: string): string {
  const cleaned = value.trim();
  if (cleaned.length < 10 || cleaned.length > COMPLETED_AT_MAX || Number.isNaN(Date.parse(cleaned))) {
    throw new Error(`Invalid ${label}`);
  }
  return cleaned;
}

export function assertDisplayName(value: string): string {
  const cleaned = value.replace(CONTROL_CHARS_RE, "").replace(/\s+/g, " ").trim();
  if (!cleaned || cleaned.length > DISPLAY_NAME_MAX) {
    throw new Error("Invalid displayName");
  }
  return cleaned;
}

export function assertGroupName(value: string): string {
  const cleaned = value.replace(CONTROL_CHARS_RE, "").replace(/\s+/g, " ").trim();
  if (!cleaned) return "Field Circle";
  if (cleaned.length > GROUP_NAME_MAX) {
    throw new Error("Invalid group name");
  }
  return cleaned;
}

export function assertInviteCode(value: string): string {
  const cleaned = value.trim().toUpperCase();
  if (cleaned.length !== 8 || [...cleaned].some((char) => !INVITE_ALPHABET.includes(char))) {
    throw new Error("Invalid invite code");
  }
  return cleaned;
}

export function assertGoogleId(value: string): string {
  const cleaned = value.trim();
  if (cleaned.length < 1 || cleaned.length > GOOGLE_ID_MAX || CONTROL_CHARS_RE.test(cleaned)) {
    throw new Error("Invalid googleId");
  }
  return cleaned;
}

export function assertFiniteInRange(value: number, min: number, max: number, label: string): number {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`Invalid ${label}`);
  }
  return value;
}

export function assertIntegerInRange(value: number, min: number, max: number, label: string): number {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`Invalid ${label}`);
  }
  return value;
}

export function assertLatLng(lat: number, lng: number): void {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    throw new Error("Invalid lat/lng");
  }
}

export function assertGuessesJson(value: string): string {
  if (value.length > GUESSES_JSON_MAX) {
    throw new Error("Invalid guessesJson");
  }
  return value;
}

export function assertRoundIndex(value: number): number {
  return assertIntegerInRange(value, 0, ROUND_COUNT - 1, "roundIndex");
}
