import type { AtlasEntry, GameMode } from "@/domain/types";

export const ATLAS_REMOTE_MODES = ["daily", "birds", "endless", "archive"] as const;
export type AtlasRemoteMode = (typeof ATLAS_REMOTE_MODES)[number];

export const ATLAS_PLAYER_KEY_MAX = 128;
export const ATLAS_SPECIES_ID_MAX = 80;
export const ATLAS_BEST_PERCENT_MIN = 0;
export const ATLAS_BEST_PERCENT_MAX = 100;
export const ATLAS_BEST_POINTS_MIN = 0;
/** Daily round 5 is 100 base × 3 multiplier. */
export const ATLAS_BEST_POINTS_MAX = 300;
export const ATLAS_TIMES_SEEN_MIN = 1;
export const ATLAS_TIMES_SEEN_MAX = 10_000;

const PLAYER_KEY_PATTERN = /^[A-Za-z0-9._:-]+$/;
const SPECIES_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type AtlasRemoteEntry = {
  speciesId: string;
  discoveredAt: string;
  bestPercent: number;
  bestPoints: number;
  timesSeen: number;
  lastMode: AtlasRemoteMode;
};

export type AtlasWritePayload = {
  playerKey: string;
  entry: AtlasRemoteEntry;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asFiniteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function isAtlasRemoteMode(value: unknown): value is AtlasRemoteMode {
  return typeof value === "string" && (ATLAS_REMOTE_MODES as readonly string[]).includes(value);
}

/** Convex atlas rows only store daily/birds/endless/archive. */
export function atlasModeForRemote(mode: GameMode | string): AtlasRemoteMode | null {
  if (isAtlasRemoteMode(mode)) return mode;
  if (mode === "pack" || mode === "challenge") return "endless";
  return null;
}

export function parsePlayerKey(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const playerKey = value.trim();
  if (playerKey.length < 1 || playerKey.length > ATLAS_PLAYER_KEY_MAX) return null;
  if (!PLAYER_KEY_PATTERN.test(playerKey)) return null;
  return playerKey;
}

export function parseAtlasEntry(value: unknown): AtlasRemoteEntry | null {
  if (!isRecord(value)) return null;

  const speciesId = typeof value.speciesId === "string" ? value.speciesId.trim() : "";
  if (
    speciesId.length < 1 ||
    speciesId.length > ATLAS_SPECIES_ID_MAX ||
    !SPECIES_ID_PATTERN.test(speciesId)
  ) {
    return null;
  }

  const discoveredAt = typeof value.discoveredAt === "string" ? value.discoveredAt.trim() : "";
  if (discoveredAt.length < 10 || discoveredAt.length > 40 || Number.isNaN(Date.parse(discoveredAt))) {
    return null;
  }

  const bestPercent = asFiniteNumber(value.bestPercent ?? value.bestPct);
  if (
    bestPercent === null ||
    bestPercent < ATLAS_BEST_PERCENT_MIN ||
    bestPercent > ATLAS_BEST_PERCENT_MAX
  ) {
    return null;
  }

  const bestPoints = asFiniteNumber(value.bestPoints);
  if (bestPoints === null || bestPoints < ATLAS_BEST_POINTS_MIN || bestPoints > ATLAS_BEST_POINTS_MAX) {
    return null;
  }

  const timesSeenRaw = value.timesSeen === undefined ? 1 : asFiniteNumber(value.timesSeen);
  if (
    timesSeenRaw === null ||
    !Number.isInteger(timesSeenRaw) ||
    timesSeenRaw < ATLAS_TIMES_SEEN_MIN ||
    timesSeenRaw > ATLAS_TIMES_SEEN_MAX
  ) {
    return null;
  }

  const lastMode = atlasModeForRemote(typeof value.lastMode === "string" ? value.lastMode : "");
  if (!lastMode) return null;

  return {
    speciesId,
    discoveredAt,
    bestPercent,
    bestPoints,
    timesSeen: timesSeenRaw,
    lastMode,
  };
}

export function parseAtlasWritePayload(value: unknown): AtlasWritePayload | null {
  if (!isRecord(value)) return null;
  const playerKey = parsePlayerKey(value.playerKey);
  const entry = parseAtlasEntry(value.entry);
  if (!playerKey || !entry) return null;
  return { playerKey, entry };
}

export function toRemoteAtlasEntry(entry: AtlasEntry): AtlasRemoteEntry | null {
  return parseAtlasEntry(entry);
}
