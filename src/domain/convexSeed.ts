import { SPECIES_CATALOG } from "@/data";
import { addDays, buildDailyPuzzle, todayIso } from "@/domain/daily";
import type { BiogeographicRealm, Species, TaxonGroup } from "@/domain/types";

/** ArchiveView lists 14 prior days. */
export const SEED_ARCHIVE_DAYS = 14;
export const SEED_FUTURE_DAYS = 30;
export const SEED_PUZZLE_MODES = ["daily", "birds"] as const;

export type SeedPuzzleMode = (typeof SEED_PUZZLE_MODES)[number];

export type SpeciesSeedRow = {
  speciesId: string;
  commonName: string;
  binomial: string;
  taxon: TaxonGroup;
  realm: BiogeographicRealm;
  difficulty: number;
  microEndemic: boolean;
};

export type DailyPuzzleSeedRow = {
  date: string;
  mode: SeedPuzzleMode;
  puzzleNumber: number;
  speciesIds: string[];
};

export type ConvexSeedPlan = {
  today: string;
  dates: string[];
  species: SpeciesSeedRow[];
  dailyPuzzles: DailyPuzzleSeedRow[];
};

export type ConvexSeedCliOptions = {
  dryRun: boolean;
  url: string | null;
  today: string;
};

export function speciesSeedRow(species: Species): SpeciesSeedRow {
  return {
    speciesId: species.id,
    commonName: species.commonName,
    binomial: species.binomial,
    taxon: species.taxon,
    realm: species.realm,
    difficulty: species.difficulty,
    microEndemic: species.microEndemic,
  };
}

export function seedDateWindow(today: string, archiveDays = SEED_ARCHIVE_DAYS, futureDays = SEED_FUTURE_DAYS): string[] {
  const dates: string[] = [];
  for (let offset = -archiveDays; offset <= futureDays; offset++) {
    dates.push(addDays(today, offset));
  }
  return dates;
}

/** Published illustrated days before the Wave 350 expansion must not be rewritten. */
export const PUBLISHED_SCHEDULE_FREEZE_BEFORE = "2027-01-01";

export function shouldKeepPublishedPuzzle(date: string, exists: boolean): boolean {
  return exists && date < PUBLISHED_SCHEDULE_FREEZE_BEFORE;
}

export function buildDailyPuzzleSeedRows(
  catalog: Species[],
  dates: string[],
  modes: readonly SeedPuzzleMode[] = SEED_PUZZLE_MODES,
): DailyPuzzleSeedRow[] {
  const rows: DailyPuzzleSeedRow[] = [];
  for (const date of dates) {
    for (const mode of modes) {
      const puzzle = buildDailyPuzzle(catalog, date, mode);
      rows.push({
        date: puzzle.date,
        mode: puzzle.mode,
        puzzleNumber: puzzle.puzzleNumber,
        speciesIds: puzzle.rounds.map((round) => round.speciesId),
      });
    }
  }
  return rows;
}

export function buildConvexSeedPlan(
  today = todayIso(),
  catalog: Species[] = SPECIES_CATALOG,
): ConvexSeedPlan {
  const dates = seedDateWindow(today);
  return {
    today,
    dates,
    species: catalog.map(speciesSeedRow),
    dailyPuzzles: buildDailyPuzzleSeedRows(catalog, dates),
  };
}

export function parseConvexSeedArgs(
  argv: string[],
  env: Record<string, string | undefined> = process.env,
): ConvexSeedCliOptions {
  let dryRun = false;
  let url: string | null = env.NEXT_PUBLIC_CONVEX_URL?.trim() || null;
  let today = todayIso();

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--dry-run") {
      dryRun = true;
      continue;
    }
    if (arg === "--url") {
      const value = argv[i + 1];
      if (!value || value.startsWith("--")) {
        throw new Error("Missing value for --url");
      }
      url = value;
      i += 1;
      continue;
    }
    if (arg === "--today") {
      const value = argv[i + 1];
      if (!value || value.startsWith("--")) {
        throw new Error("Missing value for --today");
      }
      today = value;
      i += 1;
      continue;
    }
    throw new Error(`Unknown argument: ${arg}`);
  }

  return { dryRun, url, today };
}

export function summarizeSeedPlan(plan: ConvexSeedPlan): string {
  return [
    `today=${plan.today}`,
    `dates=${plan.dates.length} (${plan.dates[0]} .. ${plan.dates[plan.dates.length - 1]})`,
    `species=${plan.species.length}`,
    `dailyPuzzles=${plan.dailyPuzzles.length}`,
  ].join(" ");
}
