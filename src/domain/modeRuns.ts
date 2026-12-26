import { MIN_PERCENTILE_SAMPLE } from "./percentile";

export const MODE_RUN_MODES = ["cousins", "connections", "transect"] as const;
export type ModeRunMode = (typeof MODE_RUN_MODES)[number];

export const MODE_SCORE_BUCKET_CAP = 512;
export const MODE_DETAIL_JSON_MAX = 4000;
export const MODE_PLAYER_HISTORY_CAP = 60;
export const MODE_PERCENTILE_MIN_SAMPLE = MIN_PERCENTILE_SAMPLE;

export type ModeRunInput = {
  mode: ModeRunMode;
  playerKey: string;
  dateKey: string;
  score: number;
  maxScore: number;
  perfectCount: number;
  mistakes: number;
  detailJson?: string;
  completedAt: string;
};

export function isModeRunMode(value: string): value is ModeRunMode {
  return (MODE_RUN_MODES as readonly string[]).includes(value);
}

export function emptyScoreBuckets(maxScore: number): number[] {
  const size = Math.max(1, Math.min(MODE_SCORE_BUCKET_CAP, Math.round(maxScore) + 1));
  return Array.from({ length: size }, () => 0);
}

export function recordModeScore(buckets: number[], score: number, maxScore: number): number[] {
  const next = buckets.length > 0 ? [...buckets] : emptyScoreBuckets(maxScore);
  const needed = Math.max(next.length, Math.min(MODE_SCORE_BUCKET_CAP, Math.round(maxScore) + 1), Math.round(score) + 1);
  while (next.length < needed && next.length < MODE_SCORE_BUCKET_CAP) next.push(0);
  const index = Math.max(0, Math.min(next.length - 1, Math.round(score)));
  next[index] = (next[index] ?? 0) + 1;
  return next;
}

export function histogramTotal(buckets: number[]): number {
  return buckets.reduce((sum, count) => sum + count, 0);
}

/**
 * Percent of finishers scoring strictly below `score`.
 * Returns null until the sample is dense enough to publish.
 */
export function computeModePercentile(score: number, buckets: number[]): number | null {
  const total = histogramTotal(buckets);
  if (total < MODE_PERCENTILE_MIN_SAMPLE) return null;
  const index = Math.max(0, Math.round(score));
  let below = 0;
  for (let i = 0; i < index && i < buckets.length; i += 1) below += buckets[i] ?? 0;
  return Math.round((below / total) * 100);
}

export function formatModePercentileCopy(percentile: number | null | undefined): string | null {
  if (percentile == null || !Number.isFinite(percentile)) return null;
  return `You beat ${Math.max(0, Math.min(100, Math.round(percentile)))}% of players today`;
}

export function validateModeRun(input: ModeRunInput): { ok: true } | { ok: false; reason: string } {
  if (!isModeRunMode(input.mode)) return { ok: false, reason: "mode_invalid" };
  if (!input.playerKey.trim()) return { ok: false, reason: "player_key_required" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.dateKey)) return { ok: false, reason: "date_invalid" };
  if (!Number.isInteger(input.score) || input.score < 0) return { ok: false, reason: "score_invalid" };
  if (!Number.isInteger(input.maxScore) || input.maxScore < 1 || input.maxScore > MODE_SCORE_BUCKET_CAP - 1) {
    return { ok: false, reason: "max_score_invalid" };
  }
  if (input.score > input.maxScore) return { ok: false, reason: "score_bounds" };
  if (!Number.isInteger(input.perfectCount) || input.perfectCount < 0) return { ok: false, reason: "perfect_invalid" };
  if (!Number.isInteger(input.mistakes) || input.mistakes < 0) return { ok: false, reason: "mistakes_invalid" };
  if (input.detailJson && input.detailJson.length > MODE_DETAIL_JSON_MAX) {
    return { ok: false, reason: "detail_too_large" };
  }
  if (Number.isNaN(Date.parse(input.completedAt))) return { ok: false, reason: "completed_at_invalid" };
  return { ok: true };
}
