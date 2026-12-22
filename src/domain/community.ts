import { hashString, mulberry32 } from "./daily";
import { DAILY_MULTIPLIERS } from "./scoring";
import type { DailyRound, DifficultyTier, GameMode } from "./types";

export const TIER_COMMUNITY_BASE: Record<DifficultyTier, number> = {
  1: 93,
  2: 82,
  3: 71,
  4: 58,
  5: 45,
};

export function communityRoundAverage(
  date: string,
  roundIndex: number,
  difficulty: DifficultyTier,
  mode: GameMode = "daily",
): number {
  const rng = mulberry32(hashString(`community:${mode}:${date}:${roundIndex}:${difficulty}`));
  const jitter = Math.round((rng() - 0.5) * 4);
  return Math.max(22, Math.min(98, TIER_COMMUNITY_BASE[difficulty] + jitter));
}

export function communityRoundAverages(
  date: string,
  rounds: Array<Pick<DailyRound, "index" | "difficulty">>,
  mode: GameMode = "daily",
): number[] {
  const raw = rounds.map((round) =>
    communityRoundAverage(date, round.index, round.difficulty, mode),
  );
  for (let i = 1; i < raw.length; i++) {
    const previous = raw[i - 1] ?? 0;
    const current = raw[i] ?? 0;
    if (current >= previous) {
      raw[i] = Math.max(22, previous - 3);
    }
  }
  return raw;
}

export function impliedCommunityTotal(averages: number[]): number {
  return averages.reduce((sum, average, index) => {
    const multiplier = DAILY_MULTIPLIERS[index] ?? 1;
    return sum + average * multiplier;
  }, 0);
}
