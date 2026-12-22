export type ScoreRankId =
  | "trail-scribe"
  | "ridge-scout"
  | "habitat-reader"
  | "field-naturalist"
  | "chief-naturalist";

export type ScoreRank = {
  id: ScoreRankId;
  title: string;
  minScore: number;
  maxScore: number;
  tip: string;
};

export const SCORE_RANKS: ScoreRank[] = [
  {
    id: "trail-scribe",
    title: "Trail Scribe",
    minScore: 0,
    maxScore: 399,
    tip: "Start with latitude: rainforests hug the equator, deserts sit near 30°, and tundra crowns the poles.",
  },
  {
    id: "ridge-scout",
    title: "Ridge Scout",
    minScore: 400,
    maxScore: 599,
    tip: "Mountain chains cast rain shadows — lush windward slopes, dry leeward basins.",
  },
  {
    id: "habitat-reader",
    title: "Habitat Reader",
    minScore: 600,
    maxScore: 799,
    tip: "Read coasts, ice edges, and river corridors before you chase a single landmark.",
  },
  {
    id: "field-naturalist",
    title: "Field Naturalist",
    minScore: 800,
    maxScore: 929,
    tip: "Island endemics stop at deep water: Madagascar, Galápagos, and Wallacea keep separate lineages.",
  },
  {
    id: "chief-naturalist",
    title: "Chief Naturalist",
    minScore: 930,
    maxScore: 1000,
    tip: "You are reading climate, relief, and isolation together — the planet is the field guide.",
  },
];

export function rankForScore(score: number): ScoreRank {
  const clamped = Math.max(0, Math.min(1000, Math.round(score)));
  for (let i = SCORE_RANKS.length - 1; i >= 0; i--) {
    const rank = SCORE_RANKS[i] as ScoreRank;
    if (clamped >= rank.minScore) return rank;
  }
  return SCORE_RANKS[0] as ScoreRank;
}

export function nextScoreRank(score: number): ScoreRank | null {
  const current = rankForScore(score);
  const index = SCORE_RANKS.findIndex((rank) => rank.id === current.id);
  return SCORE_RANKS[index + 1] ?? null;
}
