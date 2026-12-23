import type { PathTier } from "@/content/learningPaths";
import { PATHS_BY_TIER, type LearningPath } from "@/content/learningPaths";
import { hashString, mulberry32 } from "@/domain/daily";
import { selectUnitRounds } from "@/lib/paths/selectUnitRounds";

export type ExamDefinition = {
  tier: PathTier;
  slug: "easy" | "medium" | "hard";
  title: string;
  subtitle: string;
  badge: string;
  roundCount: number;
  passPercent: number;
  hints: "cost" | "hidden";
  barePlanet: boolean;
  /** Extra pass rules beyond average percent. */
  requireInsideOrClose?: { count: number; maxKm: number };
  requireMicroEndemicClose?: { count: number; maxKm: number };
  forbidRoundBelow?: number;
};

export const EXAM_DEFINITIONS: Record<PathTier, ExamDefinition> = {
  easy: {
    tier: "easy",
    slug: "easy",
    title: "Foundations Check",
    subtitle: "Eight rounds drawn from Easy Field Checks",
    badge: "Field Foundations",
    roundCount: 8,
    passPercent: 70,
    hints: "cost",
    barePlanet: false,
  },
  medium: {
    tier: "medium",
    slug: "medium",
    title: "Biogeographer's Survey",
    subtitle: "Ten rounds from Medium Field Checks",
    badge: "Biogeographer",
    roundCount: 10,
    passPercent: 75,
    hints: "hidden",
    barePlanet: false,
    requireInsideOrClose: { count: 6, maxKm: 500 },
  },
  hard: {
    tier: "hard",
    slug: "hard",
    title: "Field Naturalist Certification",
    subtitle: "Ten rounds from Hard Field Checks — micro-endemics included",
    badge: "Master Field Naturalist",
    roundCount: 10,
    passPercent: 80,
    hints: "hidden",
    barePlanet: true,
    requireMicroEndemicClose: { count: 4, maxKm: 500 },
    forbidRoundBelow: 25,
  },
};

export function examPoolSpeciesIds(tier: PathTier, paths: LearningPath[] = PATHS_BY_TIER[tier]): string[] {
  const ids: string[] = [];
  for (const path of paths) {
    for (const id of path.check.speciesIds) {
      if (!ids.includes(id)) ids.push(id);
    }
  }
  return ids;
}

export function selectExamRounds(options: {
  tier: PathTier;
  attempt?: number;
  microEndemicIds?: Set<string>;
}): { speciesIds: string[]; multipliers: number[]; seed: number } {
  const attempt = options.attempt ?? 0;
  const def = EXAM_DEFINITIONS[options.tier];
  const pool = examPoolSpeciesIds(options.tier);
  const seed = hashString(`path-exam:${options.tier}:${attempt}`);
  const rng = mulberry32(seed);

  // Prefer a balanced draw; for Hard, ensure ≥5 micro-endemics when possible.
  const micro = options.microEndemicIds
    ? pool.filter((id) => options.microEndemicIds!.has(id))
    : [];
  const rest = pool.filter((id) => !micro.includes(id));

  const shuffle = <T,>(items: T[]): T[] => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j]!, copy[i]!];
    }
    return copy;
  };

  let chosen: string[] = [];
  if (options.tier === "hard" && micro.length > 0) {
    const needMicro = Math.min(5, micro.length, def.roundCount);
    chosen = shuffle(micro).slice(0, needMicro);
    const fill = shuffle(rest).slice(0, Math.max(0, def.roundCount - chosen.length));
    chosen = shuffle([...chosen, ...fill]).slice(0, def.roundCount);
  } else {
    // Reuse unit rotation for determinism when pool is the check lists.
    const rotated = selectUnitRounds({
      pathSlug: `exam-${options.tier}`,
      unitSlug: "field-exam",
      speciesIds: shuffle(pool),
      attempt,
    });
    // Expand/truncate to exact round count.
    const bag = [...rotated.speciesIds];
    while (bag.length < def.roundCount && pool.length > 0) {
      const next = shuffle(pool).find((id) => !bag.includes(id)) ?? shuffle(pool)[0]!;
      bag.push(next);
    }
    chosen = bag.slice(0, def.roundCount);
  }

  // Flat ×1 multipliers for exams — score is average percent, not ladder points.
  return {
    speciesIds: chosen,
    multipliers: chosen.map(() => 1),
    seed,
  };
}

export type ExamRoundResult = {
  percent: number;
  distanceKm: number;
  insideRange: boolean;
  microEndemic: boolean;
};

export type ExamVerdict = {
  passed: boolean;
  averagePercent: number;
  message: string;
  weakestHint?: string;
};

export function evaluateExam(
  tier: PathTier,
  rounds: ExamRoundResult[],
  weakestPathTitle?: string,
): ExamVerdict {
  const def = EXAM_DEFINITIONS[tier];
  const averagePercent =
    rounds.length === 0 ? 0 : Math.round(rounds.reduce((sum, r) => sum + r.percent, 0) / rounds.length);

  const fails: string[] = [];
  if (averagePercent < def.passPercent) {
    fails.push(`need ${def.passPercent}% average`);
  }
  if (def.requireInsideOrClose) {
    const ok = rounds.filter((r) => r.insideRange || r.distanceKm <= def.requireInsideOrClose!.maxKm).length;
    if (ok < def.requireInsideOrClose.count) {
      fails.push(`need ${def.requireInsideOrClose.count}/${rounds.length} inside range or ≤${def.requireInsideOrClose.maxKm} km`);
    }
  }
  if (def.requireMicroEndemicClose) {
    const ok = rounds.filter(
      (r) => r.microEndemic && (r.insideRange || r.distanceKm <= def.requireMicroEndemicClose!.maxKm),
    ).length;
    if (ok < def.requireMicroEndemicClose.count) {
      fails.push(
        `need ${def.requireMicroEndemicClose.count} micro-endemics ≤${def.requireMicroEndemicClose.maxKm} km`,
      );
    }
  }
  if (typeof def.forbidRoundBelow === "number") {
    if (rounds.some((r) => r.percent < def.forbidRoundBelow!)) {
      fails.push(`no round below ${def.forbidRoundBelow}%`);
    }
  }

  if (fails.length === 0) {
    return {
      passed: true,
      averagePercent,
      message: `Certified — ${def.badge}`,
    };
  }

  const review = weakestPathTitle ? ` Review ${weakestPathTitle}.` : "";
  return {
    passed: false,
    averagePercent,
    message: `Not yet — you scored ${averagePercent}, ${def.passPercent} passes.${review}`,
    weakestHint: weakestPathTitle,
  };
}
