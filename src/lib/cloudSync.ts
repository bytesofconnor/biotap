import { CONNECTIONS_GROUP_COUNT } from "@/domain/connections";
import { puzzleNumberForDate } from "@/domain/daily";
import { writeCousinsRun, readCousinsRuns, findCousinsDailyRun } from "@/domain/cousinsOrTwins";
import { DAILY_MULTIPLIERS } from "@/domain/scoring";
import type { AtlasEntry, RoundGuess, RunResult } from "@/domain/types";
import { mergeAtlasBestPct } from "@/domain/guestMerge";
import { readConnectionsStore, writeConnectionsStore } from "@/lib/connectionsStorage";
import { saveFieldDossier } from "@/lib/fieldDossier";
import { notifyPlayerStore } from "@/lib/player-store";
import { loadAtlas, loadRuns, loadStats, saveAtlas, saveDisplayName, saveRuns, saveStats } from "@/lib/storage";
import { listTransectDailyRuns, writeTransectRun } from "@/lib/transectStorage";
import type { FieldDossier } from "@/domain/fieldDossier";

export type CloudRoundGuess = {
  lng: number;
  lat: number;
  distanceKm: number;
  speciesId?: string;
  instinctCorrect?: boolean;
  points?: number;
  percent?: number;
};

export type CloudSnapshot = {
  displayName: string;
  streak: number;
  bestDaily: number;
  atlas: Array<{
    speciesId: string;
    discoveredAt: string;
    bestPercent: number;
    bestPoints: number;
    timesSeen: number;
    lastMode: "daily" | "birds" | "endless" | "archive";
  }>;
  runs: Array<{
    dateKey: string;
    mode: "daily" | "birds";
    totalScore: number;
    roundScores: number[];
    roundGuesses?: CloudRoundGuess[];
    completedAt: string;
    source: "official" | "archive";
  }>;
  modeRuns?: Array<{
    mode: "cousins" | "connections" | "transect";
    dateKey: string;
    score: number;
    maxScore: number;
    perfectCount: number;
    mistakes: number;
    completedAt: string;
  }>;
};

export type AccountDossier = Pick<
  FieldDossier,
  "displayName" | "bio" | "homeRealm" | "favoriteTaxon" | "avatarEmblem" | "avatarColor" | "avatarMode" | "signatureSpeciesId"
>;

function stubGuess(index: number, points: number, remote?: CloudRoundGuess): RoundGuess {
  const multiplier = DAILY_MULTIPLIERS[index] ?? 1;
  const percent = remote?.percent ?? Math.max(0, Math.min(100, Math.round(points / Math.max(multiplier, 1))));
  return {
    speciesId: remote?.speciesId ?? "cloud-hydrated",
    tap: { lng: remote?.lng ?? 0, lat: remote?.lat ?? 0 },
    usedPhotoHint: false,
    distanceKm: remote?.distanceKm ?? 0,
    insideRange: (remote?.distanceKm ?? 1) === 0,
    tappedRealm: null,
    baseScore: Math.round(points / Math.max(multiplier, 1)),
    multiplier,
    points,
    percent,
  };
}

function hydrateDailyRun(remote: CloudSnapshot["runs"][number]): RunResult {
  const mode = remote.source === "archive" ? "archive" : remote.mode;
  const scores = remote.roundScores.length > 0 ? remote.roundScores : [remote.totalScore];
  const guesses = Array.from({ length: Math.max(5, scores.length) }, (_, index) =>
    stubGuess(index, scores[index] ?? 0, remote.roundGuesses?.[index]),
  );
  return {
    id: `cloud-${mode}-${remote.dateKey}`,
    date: remote.dateKey,
    mode,
    puzzleNumber: puzzleNumberForDate(remote.dateKey),
    guesses,
    totalScore: remote.totalScore,
    maxScore: remote.mode === "birds" ? 1000 : 1000,
    perfects: guesses.filter((guess) => guess.percent >= 100).length,
    completedAt: remote.completedAt,
  };
}

function hydrateModeRuns(modeRuns: NonNullable<CloudSnapshot["modeRuns"]>): void {
  if (typeof window === "undefined") return;

  for (const remote of modeRuns) {
    if (remote.mode === "cousins") {
      const existing = findCousinsDailyRun(readCousinsRuns(window.localStorage), remote.dateKey);
      if (existing) continue;
      const size = Math.max(remote.maxScore, 5);
      writeCousinsRun(window.localStorage, {
        date: remote.dateKey,
        puzzleNumber: puzzleNumberForDate(remote.dateKey),
        mode: "daily",
        pairIds: Array.from({ length: size }, (_, index) => `hydrated-${index}`),
        guesses: Array.from({ length: size }, (_, index) => ({
          pairId: `hydrated-${index}`,
          choice: "cousins",
          correct: index < remote.score,
        })),
        score: remote.score,
        completedAt: remote.completedAt,
      });
      continue;
    }

    if (remote.mode === "connections") {
      const store = readConnectionsStore();
      if (store.runs[remote.dateKey]) continue;
      store.runs[remote.dateKey] = {
        date: remote.dateKey,
        puzzleId: `hydrated-${remote.dateKey}`,
        selected: [],
        remaining: [],
        shuffleNonce: 0,
        solvedGroupIds: Array.from({ length: Math.max(0, remote.score) }, (_, index) => `group-${index}`),
        mistakes: remote.mistakes,
        guesses: [],
        status: remote.score >= CONNECTIONS_GROUP_COUNT ? "won" : "lost",
        completedAt: remote.completedAt,
      };
      writeConnectionsStore(store);
      continue;
    }

    const existing = listTransectDailyRuns().some((run) => run.date === remote.dateKey);
    if (existing) continue;
    writeTransectRun({
      date: remote.dateKey,
      mode: "daily",
      puzzleNumber: puzzleNumberForDate(remote.dateKey),
      speciesIds: [],
      guesses: [],
      totalScore: remote.score || 0,
      completedAt: remote.completedAt,
    });
  }
}

export function applyAccountDossier(dossier: AccountDossier): void {
  saveFieldDossier(dossier);
  notifyPlayerStore();
}

export function applyCloudSnapshot(snapshot: CloudSnapshot): void {
  saveDisplayName(snapshot.displayName);

  const stats = loadStats();
  const hydratedRuns = snapshot.runs.map(hydrateDailyRun);
  saveStats({
    ...stats,
    streak: {
      ...stats.streak,
      current: Math.max(stats.streak.current, snapshot.streak),
      best: Math.max(stats.streak.best, snapshot.streak),
    },
    bestDailyScore: Math.max(stats.bestDailyScore, snapshot.bestDaily),
    totalRuns: Math.max(stats.totalRuns, hydratedRuns.length),
  });

  const atlas = loadAtlas();
  const atlasById = new Map(atlas.map((entry) => [entry.speciesId, entry]));
  for (const remote of snapshot.atlas) {
    const existing = atlasById.get(remote.speciesId);
    if (!existing) {
      atlasById.set(remote.speciesId, {
        speciesId: remote.speciesId,
        discoveredAt: remote.discoveredAt,
        bestPercent: remote.bestPercent,
        bestPoints: remote.bestPoints,
        timesSeen: remote.timesSeen,
        lastMode: remote.lastMode,
      });
      continue;
    }
    const merged: AtlasEntry = {
      ...existing,
      bestPercent: mergeAtlasBestPct(existing.bestPercent, remote.bestPercent),
      bestPoints: Math.max(existing.bestPoints, remote.bestPoints),
      timesSeen: Math.max(existing.timesSeen, remote.timesSeen),
    };
    atlasById.set(remote.speciesId, merged);
  }
  saveAtlas([...atlasById.values()]);

  const localRuns = loadRuns();
  const byKey = new Map(localRuns.map((run) => [`${run.mode}:${run.date}`, run]));
  for (const remote of hydratedRuns) {
    const key = `${remote.mode}:${remote.date}`;
    const existing = byKey.get(key) ?? (remote.mode === "archive" ? byKey.get(`daily:${remote.date}`) : undefined);
    if (existing && existing.guesses.length >= 5 && existing.guesses[0]?.speciesId !== "cloud-hydrated") {
      continue;
    }
    byKey.set(key, remote);
  }
  saveRuns([...byKey.values()].sort((a, b) => b.completedAt.localeCompare(a.completedAt)));

  if (snapshot.modeRuns?.length) hydrateModeRuns(snapshot.modeRuns);

  notifyPlayerStore();
  if (typeof window !== "undefined") window.dispatchEvent(new Event("biotap-storage"));
}
