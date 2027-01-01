import { writeFileSync } from "node:fs";
import path from "node:path";
import { PRACTICE_PACKS } from "../src/content/practicePacks";
import { SPECIES_CATALOG } from "../src/data/species";
import { connectionsPuzzleForDate } from "../src/domain/connections";
import { buildCousinsDaily } from "../src/domain/cousinsOrTwins";
import { addDays, selectDailySpecies } from "../src/domain/daily";
import { selectDailyFieldStories } from "../src/domain/stories";
import { selectDailyTransect } from "../src/domain/transect";
import { selectPackRounds } from "../src/lib/packs/selectPackRounds";

/** Inclusive freeze date: published puzzles on or before this day stay pinned. */
export const SNAPSHOT_THROUGH = "2027-01-01";
/** Illustrated Daily 5 / Field Stories / Birds days that must survive later catalog growth. */
const ILLUSTRATED_PIN_FROM = "2026-12-27";

type DayMap<T> = Record<string, T>;

const daily: DayMap<string[]> = {};
const birds: DayMap<string[]> = {};
const stories: DayMap<string[]> = {};

let date = ILLUSTRATED_PIN_FROM;
while (date <= SNAPSHOT_THROUGH) {
  daily[date] = selectDailySpecies(SPECIES_CATALOG, date, "daily").map((species) => species.id);
  birds[date] = selectDailySpecies(SPECIES_CATALOG, date, "birds").map((species) => species.id);
  stories[date] = selectDailyFieldStories(SPECIES_CATALOG, date).map((species) => species.id);
  date = addDays(date, 1);
}

const out = {
  through: SNAPSHOT_THROUGH,
  catalogIds: SPECIES_CATALOG.map((species) => species.id).sort(),
  daily,
  birds,
  stories,
  connections: { [SNAPSHOT_THROUGH]: connectionsPuzzleForDate(SNAPSHOT_THROUGH).id },
  cousins: { [SNAPSHOT_THROUGH]: buildCousinsDaily(SNAPSHOT_THROUGH).map((pair) => pair.id) },
  transect: { [SNAPSHOT_THROUGH]: selectDailyTransect(SNAPSHOT_THROUGH).rounds.map((round) => round.speciesId) },
  packs: {
    [SNAPSHOT_THROUGH]: Object.fromEntries(
      PRACTICE_PACKS.map((pack) => [
        pack.slug,
        [...selectPackRounds({ pack, corpus: SPECIES_CATALOG, dateISO: SNAPSHOT_THROUGH }).speciesIds],
      ]),
    ),
  },
};

const target = path.resolve("src/data/publishedSchedule.json");
writeFileSync(target, `${JSON.stringify(out, null, 2)}\n`);
console.log(`Wrote published schedule through ${SNAPSHOT_THROUGH} to ${target}`);
