export type MergeRunSource = "official" | "archive" | undefined;

export type MergeDailyRun = {
  dateKey: string;
  mode: "daily" | "birds";
  totalScore: number;
  roundScores: number[];
  completedAt: string;
  source?: MergeRunSource;
  serverVerified?: boolean;
};

export type MergeAtlasEntry = {
  speciesId: string;
  bestPct: number;
  discoveredAt: string;
};

export function maxNumber(left: number | undefined, right: number | undefined): number {
  return Math.max(left ?? 0, right ?? 0);
}

export function isOfficialRankedRun(run: { source?: MergeRunSource }): boolean {
  return (run.source ?? "official") === "official";
}

/** Official Daily 5 / Birds first finishes stay immutable once recorded. */
export function shouldKeepExistingOfficialRun(
  existing: MergeDailyRun | null | undefined,
): boolean {
  return Boolean(existing && isOfficialRankedRun(existing));
}

export function mergeAtlasBestPct(existingBest: number | undefined, incomingBest: number): number {
  return Math.max(existingBest ?? 0, incomingBest);
}

export function earlierIso(a: string, b: string): string {
  const aTime = Date.parse(a);
  const bTime = Date.parse(b);
  if (Number.isNaN(aTime)) return b;
  if (Number.isNaN(bTime)) return a;
  return aTime <= bTime ? a : b;
}

export function mergeAtlasEntry(
  existing: MergeAtlasEntry | null | undefined,
  incoming: MergeAtlasEntry,
): MergeAtlasEntry {
  if (!existing) return incoming;
  return {
    speciesId: incoming.speciesId,
    bestPct: mergeAtlasBestPct(existing.bestPct, incoming.bestPct),
    discoveredAt: earlierIso(existing.discoveredAt, incoming.discoveredAt),
  };
}

export function unionArchiveRuns(
  existing: MergeDailyRun[],
  incoming: MergeDailyRun[],
): MergeDailyRun[] {
  const byKey = new Map<string, MergeDailyRun>();
  for (const run of existing) {
    byKey.set(`${run.dateKey}:${run.mode}`, run);
  }
  for (const run of incoming) {
    const key = `${run.dateKey}:${run.mode}`;
    const current = byKey.get(key);
    if (!current) {
      byKey.set(key, run);
      continue;
    }
    if (shouldKeepExistingOfficialRun(current)) continue;
    if (isOfficialRankedRun(run) && !isOfficialRankedRun(current)) {
      byKey.set(key, run);
    }
  }
  return [...byKey.values()];
}

export function guestClaimAlreadyApplied(
  claimedGuestIds: readonly string[],
  guestId: string,
): boolean {
  return claimedGuestIds.includes(guestId);
}
