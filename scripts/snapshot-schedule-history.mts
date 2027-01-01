import { writeFileSync } from "node:fs";
import path from "node:path";
import { SPECIES_CATALOG } from "../src/data/species";
import { connectionsPuzzleForDate, speciesIdsForPuzzle } from "../src/domain/connections";
import { buildCousinsDaily } from "../src/domain/cousinsOrTwins";
import { addDays, selectDailySpecies } from "../src/domain/daily";
import { selectDailyFieldStories } from "../src/domain/stories";
import { selectDailyTransect } from "../src/domain/transect";

const FROM = "2026-07-01";
const THROUGH = "2027-01-01";

const days: Record<
  string,
  {
    daily: string[];
    birds: string[];
    stories: string[];
    transect: string[];
    cousins: string[];
    connections: string;
  }
> = {};

let date = FROM;
while (date <= THROUGH) {
  days[date] = {
    daily: selectDailySpecies(SPECIES_CATALOG, date, "daily").map((species) => species.id),
    birds: selectDailySpecies(SPECIES_CATALOG, date, "birds").map((species) => species.id),
    stories: selectDailyFieldStories(SPECIES_CATALOG, date).map((species) => species.id),
    transect: selectDailyTransect(date).rounds.map((round) => round.speciesId),
    cousins: buildCousinsDaily(date).map((pair) => pair.id),
    connections: connectionsPuzzleForDate(date).id,
  };
  void speciesIdsForPuzzle;
  date = addDays(date, 1);
}

const target = path.resolve("src/data/scheduleHistory.json");
writeFileSync(target, `${JSON.stringify({ from: FROM, through: THROUGH, days })}\n`);
console.log(`Wrote schedule history ${FROM} .. ${THROUGH} to ${target}`);
