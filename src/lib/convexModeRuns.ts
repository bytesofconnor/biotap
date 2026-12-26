import {
  formatModePercentileCopy,
  validateModeRun,
  type ModeRunInput,
  type ModeRunMode,
} from "@/domain/modeRuns";
import { liveConvexReadable } from "@/lib/convexLive";
import { convexConfigured, getPlayerKey } from "@/lib/storage";

const RETRY_KEY = "biotap:v1:modeRunRetry";

export type ModeDailyStanding = {
  live: boolean;
  totalPlayers: number;
  avgScore: number | null;
  perfectPlayers: number;
  percentile: number | null;
  betterThanCopy: string | null;
};

export type ModeRunHistoryRow = {
  mode: ModeRunMode;
  dateKey: string;
  score: number;
  maxScore: number;
  perfectCount: number;
  mistakes: number;
  completedAt: string;
};

const EMPTY_STANDING: ModeDailyStanding = {
  live: false,
  totalPlayers: 0,
  avgScore: null,
  perfectPlayers: 0,
  percentile: null,
  betterThanCopy: null,
};

function canUseDom(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function loadRetryQueue(): ModeRunInput[] {
  if (!canUseDom()) return [];
  try {
    const raw = window.localStorage.getItem(RETRY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ModeRunInput[]) : [];
  } catch {
    return [];
  }
}

function saveRetryQueue(queue: ModeRunInput[]): void {
  if (!canUseDom()) return;
  try {
    window.localStorage.setItem(RETRY_KEY, JSON.stringify(queue.slice(0, 20)));
  } catch {
    // Quota errors must not crash a finished side mode.
  }
}

function enqueueRetry(run: ModeRunInput): void {
  const queue = loadRetryQueue().filter(
    (entry) => !(entry.playerKey === run.playerKey && entry.mode === run.mode && entry.dateKey === run.dateKey),
  );
  queue.push(run);
  saveRetryQueue(queue);
}

async function postModeRun(run: ModeRunInput): Promise<boolean> {
  const response = await fetch("/api/biotap/mode-runs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(run),
  });
  return response.ok;
}

export async function persistModeRunRemote(
  input: Omit<ModeRunInput, "playerKey"> & { playerKey?: string },
): Promise<void> {
  if (!convexConfigured()) return;
  const run: ModeRunInput = { ...input, playerKey: input.playerKey ?? getPlayerKey() };
  const validation = validateModeRun(run);
  if (!validation.ok) return;
  try {
    const ok = await postModeRun(run);
    if (!ok) enqueueRetry(run);
  } catch {
    enqueueRetry(run);
  }
}

export async function flushModeRunRetryQueue(): Promise<void> {
  if (!convexConfigured()) return;
  const remaining: ModeRunInput[] = [];
  for (const run of loadRetryQueue()) {
    try {
      const ok = await postModeRun(run);
      if (!ok) remaining.push(run);
    } catch {
      remaining.push(run);
    }
  }
  saveRetryQueue(remaining);
}

export async function fetchModeDailyStanding(
  mode: ModeRunMode,
  dateKey: string,
  score?: number,
): Promise<ModeDailyStanding> {
  if (!liveConvexReadable()) return EMPTY_STANDING;
  try {
    const params = new URLSearchParams({ mode, dateKey });
    if (typeof score === "number") params.set("score", String(score));
    const response = await fetch(`/api/biotap/mode-runs?${params.toString()}`);
    if (!response.ok) return EMPTY_STANDING;
    const payload = (await response.json()) as Partial<ModeDailyStanding>;
    const percentile = typeof payload.percentile === "number" ? payload.percentile : null;
    return {
      live: payload.live === true,
      totalPlayers: typeof payload.totalPlayers === "number" ? payload.totalPlayers : 0,
      avgScore: typeof payload.avgScore === "number" ? payload.avgScore : null,
      perfectPlayers: typeof payload.perfectPlayers === "number" ? payload.perfectPlayers : 0,
      percentile,
      betterThanCopy: payload.betterThanCopy ?? formatModePercentileCopy(percentile),
    };
  } catch {
    return EMPTY_STANDING;
  }
}

export async function fetchModeRunHistory(mode?: ModeRunMode): Promise<ModeRunHistoryRow[]> {
  if (!liveConvexReadable()) return [];
  try {
    const params = new URLSearchParams({ playerKey: getPlayerKey(), history: "1" });
    if (mode) params.set("mode", mode);
    const response = await fetch(`/api/biotap/mode-runs?${params.toString()}`);
    if (!response.ok) return [];
    const payload = (await response.json()) as { runs?: ModeRunHistoryRow[] };
    return Array.isArray(payload.runs) ? payload.runs : [];
  } catch {
    return [];
  }
}
