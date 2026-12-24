import { writeFileSync } from "node:fs";
import path from "node:path";
import { SPECIES_CATALOG } from "../src/data/species";
import { ARCHIVE_START_DATE } from "../src/domain/archive";
import { addDays, selectDailySpeciesLive } from "../src/domain/daily";

const THROUGH = "2027-12-31";

const days: Record<string, string[]> = {};
let date = ARCHIVE_START_DATE;
while (date <= THROUGH) {
  days[date] = selectDailySpeciesLive(SPECIES_CATALOG, date, "daily").map((species) => species.id);
  date = addDays(date, 1);
}

const out = {
  start: ARCHIVE_START_DATE,
  through: THROUGH,
  days,
};

const target = path.resolve("src/data/dailyPins.json");
writeFileSync(target, `${JSON.stringify(out, null, 2)}\n`);
console.log(`Wrote ${Object.keys(days).length} pinned Daily 5 days to ${target}`);
