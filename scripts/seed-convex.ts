import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";
import {
  buildConvexSeedPlan,
  parseConvexSeedArgs,
  shouldKeepPublishedPuzzle,
  summarizeSeedPlan,
  type DailyPuzzleSeedRow,
  type SpeciesSeedRow,
} from "../src/domain/convexSeed";
import {
  buildDeepTimePuzzleSeedRows,
  buildDeepTimeSpeciesSeedRows,
  type DeepTimePuzzleSeedRow,
  type DeepTimeSpeciesSeedRow,
} from "../src/domain/deepTimeSeed";

const listSpecies = makeFunctionReference<"query", Record<string, never>, Array<{ speciesId: string }>>(
  "species:list",
);

const upsertSpecies = makeFunctionReference<"mutation", SpeciesSeedRow, string>("species:upsert");


const getPuzzle = makeFunctionReference<
  "query",
  { date: string; mode: "daily" | "birds" },
  { date: string; mode: "daily" | "birds"; puzzleNumber: number; speciesIds: string[] } | null
>("dailyPuzzles:getByDate");

const upsertPuzzle = makeFunctionReference<"mutation", DailyPuzzleSeedRow, string>("dailyPuzzles:upsert");

const listDeepTimeSpecies = makeFunctionReference<"query", Record<string, never>, Array<{ speciesId: string }>>(
  "deepTime:listSpecies",
);
const upsertDeepTimeSpecies = makeFunctionReference<"mutation", DeepTimeSpeciesSeedRow, string>(
  "deepTime:upsertSpecies",
);
const getDeepTimePuzzle = makeFunctionReference<
  "query",
  { date: string },
  { date: string; puzzleNumber: number; speciesIds: string[] } | null
>("deepTime:getPuzzle");
const upsertDeepTimePuzzle = makeFunctionReference<"mutation", DeepTimePuzzleSeedRow, string>(
  "deepTime:upsertPuzzle",
);

function redactUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return "(invalid convex url)";
  }
}

async function seedSpecies(
  client: ConvexHttpClient,
  rows: SpeciesSeedRow[],
): Promise<{ created: number; updated: number }> {
  const existing = new Set((await client.query(listSpecies, {})).map((row) => row.speciesId));
  let created = 0;
  let updated = 0;
  for (const row of rows) {
    await client.mutation(upsertSpecies, row);
    if (existing.has(row.speciesId)) updated += 1;
    else created += 1;
  }
  return { created, updated };
}

async function seedPuzzles(
  client: ConvexHttpClient,
  rows: DailyPuzzleSeedRow[],
): Promise<{ created: number; updated: number }> {
  let created = 0;
  let updated = 0;
  for (const row of rows) {
    const existing = await client.query(getPuzzle, { date: row.date, mode: row.mode });
    if (shouldKeepPublishedPuzzle(row.date, Boolean(existing))) {
      updated += 1;
      continue;
    }
    await client.mutation(upsertPuzzle, row);
    if (existing) updated += 1;
    else created += 1;
  }
  return { created, updated };
}

async function seedDeepTimeSpecies(
  client: ConvexHttpClient,
  rows: DeepTimeSpeciesSeedRow[],
): Promise<{ created: number; updated: number }> {
  const existing = new Set((await client.query(listDeepTimeSpecies, {})).map((row) => row.speciesId));
  let created = 0;
  let updated = 0;
  for (const row of rows) {
    await client.mutation(upsertDeepTimeSpecies, row);
    if (existing.has(row.speciesId)) updated += 1;
    else created += 1;
  }
  return { created, updated };
}

async function seedDeepTimePuzzles(
  client: ConvexHttpClient,
  rows: DeepTimePuzzleSeedRow[],
): Promise<{ created: number; kept: number }> {
  let created = 0;
  let kept = 0;
  for (const row of rows) {
    const existing = await client.query(getDeepTimePuzzle, { date: row.date });
    if (existing) {
      kept += 1;
      continue;
    }
    await client.mutation(upsertDeepTimePuzzle, row);
    created += 1;
  }
  return { created, kept };
}

async function main(): Promise<void> {
  const options = parseConvexSeedArgs(process.argv.slice(2));
  const plan = buildConvexSeedPlan(options.today);

  if (options.dryRun) {
    console.log(`dry-run ${summarizeSeedPlan(plan)}`);
    for (const row of plan.species) {
      console.log(`species ${row.speciesId}`);
    }
    for (const row of plan.dailyPuzzles) {
      console.log(`puzzle ${row.date} ${row.mode} #${row.puzzleNumber} ${row.speciesIds.join(",")}`);
    }
    for (const row of buildDeepTimePuzzleSeedRows(options.today)) {
      console.log(`deep-time ${row.date} #${row.puzzleNumber} ${row.speciesIds.join(",")}`);
    }
    return;
  }

  if (!options.url) {
    throw new Error("Set NEXT_PUBLIC_CONVEX_URL or pass --url");
  }

  const adminKey = process.env.CONVEX_DEPLOY_KEY?.trim();
  if (!adminKey) {
    throw new Error("Set CONVEX_DEPLOY_KEY to seed internal species and daily puzzle mutations");
  }

  const client = new ConvexHttpClient(options.url);
  (client as ConvexHttpClient & { setAdminAuth: (token: string) => void }).setAdminAuth(adminKey);
  const species = await seedSpecies(client, plan.species);
  const puzzles = await seedPuzzles(client, plan.dailyPuzzles);
  const deepTimeSpecies = await seedDeepTimeSpecies(client, buildDeepTimeSpeciesSeedRows());
  const deepTimePuzzles = await seedDeepTimePuzzles(client, buildDeepTimePuzzleSeedRows(options.today));
  console.log(
    [
      `seeded ${redactUrl(options.url)}`,
      `species created=${species.created} updated=${species.updated}`,
      `dailyPuzzles created=${puzzles.created} updated=${puzzles.updated}`,
      `deepTimeSpecies created=${deepTimeSpecies.created} updated=${deepTimeSpecies.updated}`,
      `deepTimePuzzles created=${deepTimePuzzles.created} kept=${deepTimePuzzles.kept}`,
    ].join(" "),
  );
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Seed failed";
  console.error(message.replace(/https?:\/\/\S+/g, "(redacted-url)"));
  process.exitCode = 1;
});
