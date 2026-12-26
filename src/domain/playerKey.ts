export const PLAYER_KEY_MAX = 128;
export const PLAYER_KEY_PATTERN = /^[A-Za-z0-9._:-]+$/;

export function parsePlayerKey(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const playerKey = value.trim();
  if (playerKey.length < 1 || playerKey.length > PLAYER_KEY_MAX) return null;
  if (!PLAYER_KEY_PATTERN.test(playerKey)) return null;
  return playerKey;
}
