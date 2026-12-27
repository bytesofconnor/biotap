import type { AtlasEntry } from "@/domain/types";
import { mergeAtlasBestPct } from "@/domain/guestMerge";
import { notifyPlayerStore } from "@/lib/player-store";
import { loadAtlas, loadStats, saveAtlas, saveDisplayName, saveStats } from "@/lib/storage";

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
    completedAt: string;
    source: "official" | "archive";
  }>;
};

export function applyCloudSnapshot(snapshot: CloudSnapshot): void {
  saveDisplayName(snapshot.displayName);

  const stats = loadStats();
  saveStats({
    ...stats,
    streak: {
      ...stats.streak,
      current: Math.max(stats.streak.current, snapshot.streak),
      best: Math.max(stats.streak.best, snapshot.streak),
    },
    bestDailyScore: Math.max(stats.bestDailyScore, snapshot.bestDaily),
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
  notifyPlayerStore();
}
