import type { PackSlug } from "@/content/practicePacks";
import { PACK_SLUGS } from "@/content/practicePacks";

export const PACK_STATS_KEY = "biotap.packs.stats.v1";

export type PackStat = {
  best: number;
  plays: number;
  lastScore: number;
  lastPlayedISO: string;
  completedDates: string[];
};

export type PackStats = Record<PackSlug, PackStat>;

export function emptyPackStats(): PackStats {
  const stats = {} as PackStats;
  for (const slug of PACK_SLUGS) {
    stats[slug] = { best: 0, plays: 0, lastScore: 0, lastPlayedISO: "", completedDates: [] };
  }
  return stats;
}

/** Cached server snapshot for useSyncExternalStore. Must keep a stable identity. */
export const SERVER_PACK_STATS: PackStats = emptyPackStats();

export function getServerPackStats(): PackStats {
  return SERVER_PACK_STATS;
}

export function recordPackPlay(stats: PackStats, slug: PackSlug, score: number, dateISO: string): PackStats {
  const current = stats[slug] ?? emptyPackStats()[slug];
  const completedDates = current.completedDates.includes(dateISO)
    ? current.completedDates
    : [...current.completedDates, dateISO];
  return {
    ...stats,
    [slug]: {
      best: Math.max(current.best, score),
      plays: current.plays + 1,
      lastScore: score,
      lastPlayedISO: dateISO,
      completedDates,
    },
  };
}

let cachedPackStats: PackStats | null = null;

export function loadPackStats(): PackStats {
  if (typeof window === "undefined") return SERVER_PACK_STATS;
  if (cachedPackStats) return cachedPackStats;
  try {
    const raw = window.localStorage.getItem(PACK_STATS_KEY);
    cachedPackStats = raw ? { ...emptyPackStats(), ...(JSON.parse(raw) as PackStats) } : emptyPackStats();
    return cachedPackStats;
  } catch {
    cachedPackStats = emptyPackStats();
    return cachedPackStats;
  }
}

export function subscribePackStats(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = () => {
    cachedPackStats = null;
    onStoreChange();
  };
  window.addEventListener("biotap-storage", onStorage);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener("biotap-storage", onStorage);
    window.removeEventListener("storage", onStorage);
  };
}

export function savePackStats(stats: PackStats): void {
  if (typeof window === "undefined") return;
  cachedPackStats = stats;
  window.localStorage.setItem(PACK_STATS_KEY, JSON.stringify(stats));
  window.dispatchEvent(new Event("biotap-storage"));
}
