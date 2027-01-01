import { readCousinsRuns } from "@/domain/cousinsOrTwins";
import { TRANSECT_RUN_MAX } from "@/domain/transectKeys";
import { readConnectionsStore } from "@/lib/connectionsStorage";
import { listTransectDailyRuns } from "@/lib/transectStorage";
import { getPlayerKey, loadAtlas, loadRuns, loadStats } from "@/lib/storage";

const CLAIMED_PREFIX = "biotap:v1:claimedGuest:";
const MERGE_DISMISS_PREFIX = "biotap:v1:mergePreviewDismissed:";

export type GuestClaimPayload = {
  guestId: string;
  playerKey: string;
  streak: number;
  bestDaily: number;
  runs: Array<{
    dateKey: string;
    mode: "daily" | "birds";
    totalScore: number;
    roundScores: number[];
    completedAt: string;
    source: "official" | "archive";
  }>;
  atlas: Array<{
    speciesId: string;
    bestPct: number;
    discoveredAt: string;
  }>;
  modeRuns: Array<{
    mode: "cousins" | "connections" | "transect";
    dateKey: string;
    score: number;
    maxScore: number;
    perfectCount: number;
    mistakes: number;
    completedAt: string;
  }>;
};

function canUseDom(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function localGuestHasProgress(): boolean {
  if (!canUseDom()) return false;
  const runs = loadRuns();
  const atlas = loadAtlas();
  const stats = loadStats();
  if (runs.length > 0 || atlas.length > 0) return true;
  if (stats.totalRuns > 0 || stats.bestDailyScore > 0 || stats.streak.best > 0) return true;
  if (readCousinsRuns(window.localStorage).length > 0) return true;
  if (Object.keys(readConnectionsStore().runs).length > 0) return true;
  if (listTransectDailyRuns().length > 0) return true;
  return false;
}

export function collectGuestClaimPayload(): GuestClaimPayload {
  const playerKey = getPlayerKey();
  const stats = loadStats();
  const runs = loadRuns()
    .filter((run) => run.mode === "daily" || run.mode === "birds" || run.mode === "archive")
    .map((run) => ({
      dateKey: run.date,
      mode: (run.mode === "birds" ? "birds" : "daily") as "daily" | "birds",
      totalScore: run.totalScore,
      roundScores: run.guesses.map((guess) => guess.points),
      completedAt: run.completedAt,
      source: (run.mode === "archive" ? "archive" : "official") as "official" | "archive",
    }));
  const atlas = loadAtlas().map((entry) => ({
    speciesId: entry.speciesId,
    bestPct: entry.bestPercent,
    discoveredAt: entry.discoveredAt,
  }));

  const cousins = readCousinsRuns(typeof window === "undefined" ? null : window.localStorage)
    .filter((run) => run.mode === "daily")
    .map((run) => ({
      mode: "cousins" as const,
      dateKey: run.date,
      score: run.score,
      maxScore: 5,
      perfectCount: run.guesses.filter((guess) => guess.correct).length,
      mistakes: run.guesses.filter((guess) => !guess.correct).length,
      completedAt: run.completedAt,
    }));

  const connections = Object.values(readConnectionsStore().runs)
    .filter((run) => run.status === "won" || run.status === "lost")
    .map((run) => ({
      mode: "connections" as const,
      dateKey: run.date,
      score: run.status === "won" ? Math.max(0, 3 - run.mistakes) : 0,
      maxScore: 3,
      perfectCount: run.status === "won" && run.mistakes === 0 ? 1 : 0,
      mistakes: run.mistakes,
      completedAt: run.completedAt ?? new Date().toISOString(),
    }));

  const transect = listTransectDailyRuns().map((run) => ({
    mode: "transect" as const,
    dateKey: run.date,
    score: run.totalScore,
    maxScore: TRANSECT_RUN_MAX,
    perfectCount: run.guesses.filter((guess) => guess.score >= 100).length,
    mistakes: 0,
    completedAt: run.completedAt,
  }));

  return {
    guestId: playerKey,
    playerKey,
    streak: stats.streak.current,
    bestDaily: stats.bestDailyScore,
    runs,
    atlas,
    modeRuns: [...cousins, ...connections, ...transect],
  };
}

export function markGuestClaimed(guestId: string): void {
  if (!canUseDom()) return;
  window.localStorage.setItem(`${CLAIMED_PREFIX}${guestId}`, "1");
  window.dispatchEvent(new Event("biotap-storage"));
}

export function isGuestClaimedLocally(guestId: string): boolean {
  if (!canUseDom()) return false;
  return window.localStorage.getItem(`${CLAIMED_PREFIX}${guestId}`) === "1";
}

export function dismissMergePreview(guestId: string): void {
  if (!canUseDom()) return;
  window.localStorage.setItem(`${MERGE_DISMISS_PREFIX}${guestId}`, "1");
  window.dispatchEvent(new Event("biotap-storage"));
}

export function isMergePreviewDismissed(guestId: string): boolean {
  if (!canUseDom()) return false;
  return window.localStorage.getItem(`${MERGE_DISMISS_PREFIX}${guestId}`) === "1";
}
