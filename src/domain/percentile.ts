export const DAILY_HISTOGRAM_BUCKETS = 21;
export const DAILY_BUCKET_SIZE = 50;
export const MIN_PERCENTILE_SAMPLE = 8;

export function emptyHistogram(): number[] {
  return Array.from({ length: DAILY_HISTOGRAM_BUCKETS }, () => 0);
}

export function bucketIndexForScore(score: number): number {
  const clamped = Math.max(0, Math.min(1000, Math.round(score)));
  return Math.min(DAILY_HISTOGRAM_BUCKETS - 1, Math.floor(clamped / DAILY_BUCKET_SIZE));
}

export function histogramTotal(buckets: number[]): number {
  return buckets.reduce((sum, count) => sum + count, 0);
}

export function averageFromHistogram(buckets: number[]): number | null {
  const total = histogramTotal(buckets);
  if (total === 0) return null;
  let weighted = 0;
  buckets.forEach((count, index) => {
    const midpoint = index === DAILY_HISTOGRAM_BUCKETS - 1 ? 1000 : index * DAILY_BUCKET_SIZE + DAILY_BUCKET_SIZE / 2;
    weighted += count * midpoint;
  });
  return Math.round(weighted / total);
}

/**
 * Percent of finishers scoring strictly below `score`.
 * Returns null until the sample is dense enough to publish.
 */
export function computePercentile(score: number, buckets: number[]): number | null {
  const total = histogramTotal(buckets);
  if (total < MIN_PERCENTILE_SAMPLE) return null;
  const index = bucketIndexForScore(score);
  let below = 0;
  for (let i = 0; i < index; i += 1) below += buckets[i] ?? 0;
  return Math.round((below / total) * 100);
}

export function computePercentileFromScores(score: number, scores: number[]): number | null {
  if (scores.length < MIN_PERCENTILE_SAMPLE) return null;
  const below = scores.filter((value) => value < score).length;
  return Math.round((below / scores.length) * 100);
}

export function recordScoreInHistogram(buckets: number[], score: number): number[] {
  const next = buckets.length === DAILY_HISTOGRAM_BUCKETS ? [...buckets] : emptyHistogram();
  const index = bucketIndexForScore(score);
  next[index] = (next[index] ?? 0) + 1;
  return next;
}
