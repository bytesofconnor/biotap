import type { AtlasEntry, PlayerStats, RunResult, StreakState } from "@/domain/types";
import { toRemoteAtlasEntry } from "@/lib/atlasRemote";

const RUNS_KEY = "biotap:v1:runs";
const ATLAS_KEY = "biotap:v1:atlas";
const STATS_KEY = "biotap:v1:stats";
const SETTINGS_KEY = "biotap:v1:settings";
const PLAYER_KEY = "biotap:v1:player";
const RUN_RETRY_KEY = "biotap:v1:runRetry";
const ATLAS_RETRY_KEY = "biotap:v1:atlasRetry";
const DISPLAY_NAME_KEY = "biotap:v1:displayName";

export const DEFAULT_DISPLAY_NAME = "Naturalist";
export const DISPLAY_NAME_MAX = 32;

export type PlayerSettings = {
  muted: boolean;
  /** `null` means follow the one-tap default. */
  tapToConfirm: boolean | null;
  holdToPlace: boolean;
  dragGuardMs: 0 | 300 | 500 | 800;
  pinchGuardMs: 0 | 300 | 500 | 800;
  inertiaSensitivity: number;
  startOnTodaysGlobe: boolean;
  specimens3d: boolean;
};

const DEFAULT_STREAK: StreakState = {
  current: 0,
  best: 0,
  lastCompletedDate: null,
};

const DEFAULT_STATS: PlayerStats = {
  streak: DEFAULT_STREAK,
  totalRuns: 0,
  totalPerfects: 0,
  bestDailyScore: 0,
  birdsRuns: 0,
};

const DEFAULT_SETTINGS: PlayerSettings = {
  muted: false,
  tapToConfirm: null,
  holdToPlace: false,
  dragGuardMs: 500,
  pinchGuardMs: 500,
  inertiaSensitivity: 0.7,
  startOnTodaysGlobe: false,
  specimens3d: true,
};

function canUseDom(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readJson<T>(key: string, fallback: T): T {
  if (!canUseDom()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (!canUseDom()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event("biotap-storage"));
  } catch {
    // iOS Safari private mode and QuotaExceededError must not crash a finished Daily 5.
  }
}

export function convexConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_CONVEX_URL);
}

export function getPlayerKey(): string {
  if (!canUseDom()) return "server";
  const existing = window.localStorage.getItem(PLAYER_KEY);
  if (existing) return existing;
  const created = `local-${crypto.randomUUID()}`;
  window.localStorage.setItem(PLAYER_KEY, created);
  return created;
}

export function loadRuns(): RunResult[] {
  return readJson<RunResult[]>(RUNS_KEY, []);
}

export function saveRuns(runs: RunResult[]): void {
  writeJson(RUNS_KEY, runs);
}

const HISTORY_MODES = new Set<RunResult["mode"]>(["daily", "archive", "birds"]);
const OTHER_RUN_CAP = 200;

export function retainRuns(runs: RunResult[]): RunResult[] {
  let otherKept = 0;
  return runs.filter((run) => {
    if (HISTORY_MODES.has(run.mode)) return true;
    otherKept += 1;
    return otherKept <= OTHER_RUN_CAP;
  });
}

function isPreservedHistoryRun(run: RunResult): boolean {
  return HISTORY_MODES.has(run.mode) && run.guesses.length >= 5;
}

export function upsertRun(run: RunResult): RunResult[] {
  const runs = loadRuns();
  const index = runs.findIndex(
    (entry) => entry.date === run.date && entry.mode === run.mode && run.mode !== "endless" && run.mode !== "pack",
  );
  if (index >= 0) {
    // Keep the first recorded Daily 5 / archive / birds score. Practice replays
    // and accidental restarts must not overwrite a finished day.
    if (isPreservedHistoryRun(runs[index]!)) return runs;
    runs[index] = run;
  } else {
    runs.unshift(run);
  }
  saveRuns(retainRuns(runs));
  return loadRuns();
}

export function loadAtlas(): AtlasEntry[] {
  return readJson<AtlasEntry[]>(ATLAS_KEY, []);
}

export function saveAtlas(entries: AtlasEntry[]): void {
  writeJson(ATLAS_KEY, entries);
}

export function loadStats(): PlayerStats {
  return readJson<PlayerStats>(STATS_KEY, DEFAULT_STATS);
}

export function saveStats(stats: PlayerStats): void {
  writeJson(STATS_KEY, stats);
}

function asGuardMs(value: unknown): PlayerSettings["dragGuardMs"] {
  return value === 0 || value === 300 || value === 500 || value === 800 ? value : DEFAULT_SETTINGS.dragGuardMs;
}

export function loadSettings(): PlayerSettings {
  const stored = readJson<Partial<PlayerSettings>>(SETTINGS_KEY, {});
  const inertia =
    typeof stored.inertiaSensitivity === "number" && Number.isFinite(stored.inertiaSensitivity)
      ? Math.max(0, Math.min(1, stored.inertiaSensitivity))
      : DEFAULT_SETTINGS.inertiaSensitivity;
  return {
    muted: stored.muted ?? DEFAULT_SETTINGS.muted,
    tapToConfirm: typeof stored.tapToConfirm === "boolean" ? stored.tapToConfirm : null,
    holdToPlace: stored.holdToPlace === true,
    dragGuardMs: asGuardMs(stored.dragGuardMs),
    pinchGuardMs: asGuardMs(stored.pinchGuardMs),
    inertiaSensitivity: inertia,
    startOnTodaysGlobe: stored.startOnTodaysGlobe === true,
    specimens3d: stored.specimens3d !== false,
  };
}

export function saveSettings(settings: PlayerSettings): void {
  writeJson(SETTINGS_KEY, settings);
}

export function sanitizeDisplayName(value: string): string {
  return value.replace(/\s+/g, " ").trim().slice(0, DISPLAY_NAME_MAX);
}

export function loadDisplayName(): string {
  if (!canUseDom()) return DEFAULT_DISPLAY_NAME;
  const stored = window.localStorage.getItem(DISPLAY_NAME_KEY);
  if (!stored) return DEFAULT_DISPLAY_NAME;
  const cleaned = sanitizeDisplayName(stored);
  return cleaned || DEFAULT_DISPLAY_NAME;
}

export function saveDisplayName(name: string): string {
  const cleaned = sanitizeDisplayName(name) || DEFAULT_DISPLAY_NAME;
  if (canUseDom()) {
    window.localStorage.setItem(DISPLAY_NAME_KEY, cleaned);
    window.dispatchEvent(new Event("biotap-storage"));
  }
  return cleaned;
}

export function findRun(date: string, mode: RunResult["mode"]): RunResult | undefined {
  return loadRuns().find((run) => run.date === date && run.mode === mode);
}

export function findRunSafe(date: string, mode: RunResult["mode"]): RunResult | undefined {
  return findRun(date, mode);
}

type RetryRun = { playerKey: string; run: RunResult };

function loadRetryQueue(): RetryRun[] {
  return readJson<RetryRun[]>(RUN_RETRY_KEY, []);
}

function saveRetryQueue(queue: RetryRun[]): void {
  writeJson(RUN_RETRY_KEY, queue.slice(0, 20));
}

function enqueueRunRetry(payload: RetryRun): void {
  const queue = loadRetryQueue().filter(
    (entry) => !(entry.run.date === payload.run.date && entry.run.mode === payload.run.mode),
  );
  queue.push(payload);
  saveRetryQueue(queue);
}

async function postRun(payload: RetryRun): Promise<boolean> {
  const response = await fetch("/api/biotap/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return response.ok;
}

export async function persistRunRemote(run: RunResult): Promise<void> {
  if (!convexConfigured()) return;
  const payload = { playerKey: getPlayerKey(), run };
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    enqueueRunRetry(payload);
    return;
  }
  try {
    const ok = await postRun(payload);
    if (!ok) enqueueRunRetry(payload);
  } catch {
    enqueueRunRetry(payload);
  }
}

export async function flushRunRetryQueue(): Promise<void> {
  if (!convexConfigured()) return;
  const remaining: RetryRun[] = [];
  for (const payload of loadRetryQueue()) {
    try {
      const ok = await postRun(payload);
      if (!ok) remaining.push(payload);
    } catch {
      remaining.push(payload);
    }
  }
  saveRetryQueue(remaining);
}

type RetryAtlas = { playerKey: string; entry: AtlasEntry };

function loadAtlasRetryQueue(): RetryAtlas[] {
  return readJson<RetryAtlas[]>(ATLAS_RETRY_KEY, []);
}

function saveAtlasRetryQueue(queue: RetryAtlas[]): void {
  writeJson(ATLAS_RETRY_KEY, queue.slice(0, 40));
}

function enqueueAtlasRetry(payload: RetryAtlas): void {
  const queue = loadAtlasRetryQueue().filter(
    (entry) =>
      !(entry.playerKey === payload.playerKey && entry.entry.speciesId === payload.entry.speciesId),
  );
  queue.push(payload);
  saveAtlasRetryQueue(queue);
}

async function postAtlas(payload: RetryAtlas): Promise<boolean> {
  const remoteEntry = toRemoteAtlasEntry(payload.entry);
  if (!remoteEntry) return true;
  const response = await fetch("/api/biotap/atlas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerKey: payload.playerKey, entry: remoteEntry }),
  });
  return response.ok;
}

export async function flushAtlasRetryQueue(): Promise<void> {
  if (!convexConfigured()) return;
  const remaining: RetryAtlas[] = [];
  for (const payload of loadAtlasRetryQueue()) {
    try {
      const ok = await postAtlas(payload);
      if (!ok) remaining.push(payload);
    } catch {
      remaining.push(payload);
    }
  }
  saveAtlasRetryQueue(remaining);
}

export async function persistAtlasRemote(entry: AtlasEntry): Promise<void> {
  if (!convexConfigured()) return;
  const payload = { playerKey: getPlayerKey(), entry };
  try {
    await flushAtlasRetryQueue();
    const ok = await postAtlas(payload);
    if (!ok) enqueueAtlasRetry(payload);
  } catch {
    enqueueAtlasRetry(payload);
  }
}
