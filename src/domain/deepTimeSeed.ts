import { addDays, todayIso } from "@/domain/daily";
import { DEEP_TIME_SPECIES, deepTimePool } from "@/data/deepTime";
import { buildDeepTimeDaily, deepTimePuzzleNumber, type DeepTimePack, type DeepTimeReveal } from "@/domain/deepTime";
import { SEED_ARCHIVE_DAYS, SEED_FUTURE_DAYS, seedDateWindow } from "@/domain/convexSeed";

export type DeepTimeSpeciesSeedRow = {
  speciesId: string;
  pack: DeepTimePack;
  slice: string;
  reveal: DeepTimeReveal;
  commonName: string;
  binomial: string;
  sitesJson: string;
  sourcesJson: string;
};

export type DeepTimePuzzleSeedRow = {
  date: string;
  puzzleNumber: number;
  speciesIds: string[];
};

export function buildDeepTimeSpeciesSeedRows(): DeepTimeSpeciesSeedRow[] {
  return DEEP_TIME_SPECIES.map((species) => ({
    speciesId: species.id,
    pack: species.pack,
    slice: species.slice,
    reveal: species.reveal,
    commonName: species.common,
    binomial: species.binomial,
    sitesJson: JSON.stringify(
      species.sites.map((site) => ({
        lng: site.lng,
        lat: site.lat,
        paleoLng: site.paleoLng,
        paleoLat: site.paleoLat,
      })),
    ),
    sourcesJson: JSON.stringify(species.sources),
  }));
}

export function buildDeepTimePuzzleSeedRows(today = todayIso()): DeepTimePuzzleSeedRow[] {
  const pool = deepTimePool();
  return seedDateWindow(today, SEED_ARCHIVE_DAYS, SEED_FUTURE_DAYS).map((date) => ({
    date,
    puzzleNumber: deepTimePuzzleNumber(date),
    speciesIds: buildDeepTimeDaily(date, pool),
  }));
}

export function deepTimeSeedDates(today = todayIso()): string[] {
  return seedDateWindow(today);
}

export function previousDeepTimeDate(date: string): string {
  return addDays(date, -1);
}
