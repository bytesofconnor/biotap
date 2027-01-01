import { PRACTICE_PACKS } from "../src/content/practicePacks";
import { SPECIES_CATALOG } from "../src/data/species";
import { connectionsPuzzleForDate, speciesIdsForPuzzle } from "../src/domain/connections";
import { buildCousinsDaily } from "../src/domain/cousinsOrTwins";
import { addDays, selectDailySpecies } from "../src/domain/daily";
import { selectDailyFieldStories } from "../src/domain/stories";
import {
  LIVE_SCHEDULE_START,
  noRepeatWindowDays,
  scheduledDay,
} from "../src/domain/speciesSchedule";
import { dailyTransectSpeciesPool, selectDailyTransect, transectPoolByBucket } from "../src/domain/transect";
import { BIRDS_MODE_SPECIES } from "../src/data/species";
import { selectPackRounds } from "../src/lib/packs/selectPackRounds";

const START = "2027-01-01";
const END = "2027-12-31";

type GameReport = {
  game: string;
  pool: number;
  picks: number;
  window: number;
  minGap: number;
  medianGap: number;
  maxSameDayOverlap: number;
  meanRealms: number;
};

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!;
}

function gapsFor(rows: Array<{ date: string; ids: string[] }>): { min: number; median: number } {
  const last = new Map<string, string>();
  const gaps: number[] = [];
  for (const row of rows) {
    for (const id of row.ids) {
      const previous = last.get(id);
      if (previous) gaps.push(Math.round((Date.parse(row.date) - Date.parse(previous)) / 86_400_000));
      last.set(id, row.date);
    }
  }
  return { min: gaps.length ? Math.min(...gaps) : 0, median: median(gaps) };
}

function realmMean(rows: Array<{ ids: string[] }>): number {
  const byId = new Map(SPECIES_CATALOG.map((species) => [species.id, species]));
  const counts = rows.map((row) => new Set(row.ids.map((id) => byId.get(id)?.realm).filter(Boolean)).size);
  return counts.reduce((sum, value) => sum + value, 0) / Math.max(1, counts.length);
}

const games: Record<string, Array<{ date: string; ids: string[] }>> = {
  daily: [],
  birds: [],
  stories: [],
  transect: [],
  cousins: [],
  connections: [],
};
for (const pack of PRACTICE_PACKS) games[`pack:${pack.slug}`] = [];

let date = START;
let maxSameDayOverlap = 0;
while (date <= END) {
  const daily = selectDailySpecies(SPECIES_CATALOG, date, "daily").map((species) => species.id);
  const birds = selectDailySpecies(SPECIES_CATALOG, date, "birds").map((species) => species.id);
  const stories = selectDailyFieldStories(SPECIES_CATALOG, date).map((species) => species.id);
  const transect = selectDailyTransect(date).rounds.map((round) => round.speciesId);
  const cousins = buildCousinsDaily(date).flatMap((pair) => [pair.leftId, pair.rightId]);
  const connections = speciesIdsForPuzzle(connectionsPuzzleForDate(date));
  games.daily.push({ date, ids: daily });
  games.birds.push({ date, ids: birds });
  games.stories.push({ date, ids: stories });
  games.transect.push({ date, ids: transect });
  games.cousins.push({ date, ids: cousins });
  games.connections.push({ date, ids: connections });
  for (const pack of PRACTICE_PACKS) {
    games[`pack:${pack.slug}`]!.push({
      date,
      ids: [...selectPackRounds({ pack, corpus: SPECIES_CATALOG, dateISO: date }).speciesIds],
    });
  }
  if (date >= LIVE_SCHEDULE_START) {
    const headline = [daily, birds, stories, transect, cousins, connections];
    const seen = new Map<string, number>();
    for (const ids of headline) {
      for (const id of new Set(ids)) seen.set(id, (seen.get(id) ?? 0) + 1);
    }
    maxSameDayOverlap = Math.max(maxSameDayOverlap, ...[...seen.values()].map((count) => count - 1), 0);
  }
  date = addDays(date, 1);
}

const reports: GameReport[] = [
  {
    game: "Daily 5",
    pool: SPECIES_CATALOG.length,
    picks: 5,
    window: noRepeatWindowDays(SPECIES_CATALOG.length, 5),
    ...(() => {
      const gap = gapsFor(games.daily.filter((row) => row.date >= LIVE_SCHEDULE_START));
      return { minGap: gap.min, medianGap: gap.median };
    })(),
    maxSameDayOverlap,
    meanRealms: realmMean(games.daily.filter((row) => row.date >= LIVE_SCHEDULE_START)),
  },
  {
    game: "Field Stories",
    pool: SPECIES_CATALOG.length,
    picks: 5,
    window: noRepeatWindowDays(SPECIES_CATALOG.length, 5),
    ...(() => {
      const gap = gapsFor(games.stories.filter((row) => row.date >= LIVE_SCHEDULE_START));
      return { minGap: gap.min, medianGap: gap.median };
    })(),
    maxSameDayOverlap,
    meanRealms: realmMean(games.stories.filter((row) => row.date >= LIVE_SCHEDULE_START)),
  },
  {
    game: "Birds",
    pool: BIRDS_MODE_SPECIES.length,
    picks: 5,
    window: noRepeatWindowDays(BIRDS_MODE_SPECIES.length, 5),
    ...(() => {
      const gap = gapsFor(games.birds.filter((row) => row.date >= LIVE_SCHEDULE_START));
      return { minGap: gap.min, medianGap: gap.median };
    })(),
    maxSameDayOverlap,
    meanRealms: realmMean(games.birds.filter((row) => row.date >= LIVE_SCHEDULE_START)),
  },
  {
    game: "Vertical Transect",
    pool: dailyTransectSpeciesPool().length,
    picks: 5,
    window: Math.min(
      noRepeatWindowDays(dailyTransectSpeciesPool().length, 5),
      noRepeatWindowDays(transectPoolByBucket("marine", dailyTransectSpeciesPool()).length, 2),
      noRepeatWindowDays(transectPoolByBucket("lowland", dailyTransectSpeciesPool()).length, 1),
      noRepeatWindowDays(transectPoolByBucket("mountain", dailyTransectSpeciesPool()).length, 2),
    ),
    ...(() => {
      const gap = gapsFor(games.transect.filter((row) => row.date >= LIVE_SCHEDULE_START));
      return { minGap: gap.min, medianGap: gap.median };
    })(),
    maxSameDayOverlap,
    meanRealms: realmMean(games.transect.filter((row) => row.date >= LIVE_SCHEDULE_START)),
  },
  {
    game: "Relatives or Lookalikes",
    pool: new Set(games.cousins.flatMap((row) => row.ids)).size,
    picks: 10,
    window: noRepeatWindowDays(new Set(games.cousins.flatMap((row) => row.ids)).size, 10),
    ...(() => {
      const gap = gapsFor(games.cousins.filter((row) => row.date >= LIVE_SCHEDULE_START));
      return { minGap: gap.min, medianGap: gap.median };
    })(),
    maxSameDayOverlap,
    meanRealms: realmMean(games.cousins.filter((row) => row.date >= LIVE_SCHEDULE_START)),
  },
  {
    game: "BioConnections",
    pool: new Set(games.connections.flatMap((row) => row.ids)).size,
    picks: 9,
    window: noRepeatWindowDays(new Set(games.connections.flatMap((row) => row.ids)).size, 9),
    ...(() => {
      const gap = gapsFor(games.connections.filter((row) => row.date >= LIVE_SCHEDULE_START));
      return { minGap: gap.min, medianGap: gap.median };
    })(),
    maxSameDayOverlap,
    meanRealms: realmMean(games.connections.filter((row) => row.date >= LIVE_SCHEDULE_START)),
  },
];

for (const pack of PRACTICE_PACKS) {
  const rows = games[`pack:${pack.slug}`]!.filter((row) => row.date >= LIVE_SCHEDULE_START);
  const pool = new Set(games[`pack:${pack.slug}`]!.flatMap((row) => row.ids)).size;
  const gap = gapsFor(rows);
  reports.push({
    game: `Pack ${pack.slug}`,
    pool,
    picks: 5,
    window: noRepeatWindowDays(Math.max(pool, 5), 5),
    minGap: gap.min,
    medianGap: gap.median,
    maxSameDayOverlap,
    meanRealms: realmMean(rows),
  });
}

console.log("Wallacea 2027 species schedule report");
console.log(`Catalog ${SPECIES_CATALOG.length} · live schedule ${LIVE_SCHEDULE_START} .. ${END}`);
console.log(`Max same-day cross-game overlap (headline games, live days): ${maxSameDayOverlap}`);
console.log("");
console.log(
  ["game", "pool", "picks", "window", "minGap", "medianGap", "meanRealms"].map((value) => value.padEnd(22)).join(""),
);
for (const report of reports) {
  console.log(
    [
      report.game,
      String(report.pool),
      String(report.picks),
      String(report.window),
      String(report.minGap),
      String(report.medianGap),
      report.meanRealms.toFixed(2),
    ]
      .map((value) => value.padEnd(22))
      .join(""),
  );
}

const daily = reports.find((report) => report.game === "Daily 5")!;
const stories = reports.find((report) => report.game === "Field Stories")!;
if (daily.minGap < daily.window) throw new Error(`Daily 5 min gap ${daily.minGap} < window ${daily.window}`);
if (stories.minGap < stories.window) throw new Error(`Field Stories min gap ${stories.minGap} < window ${stories.window}`);
if (daily.window < 30) throw new Error("Daily 5 window fell below the 30-day owner floor");

const live = scheduledDay(SPECIES_CATALOG, "2027-12-31");
if (live.daily.length !== 5) throw new Error("Failed to generate the 2027-12-31 schedule");
console.log("\nAssertions passed.");
