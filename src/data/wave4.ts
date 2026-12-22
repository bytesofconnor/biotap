import type { RangeGeoJSON } from "@/domain/types";
import type { NaturalistNote } from "./naturalist";
import type { RawSpecies } from "./enrich";
import wave4Species from "./wave4-species.json";

type Wave4Record = RawSpecies & {
  notes: NaturalistNote;
  biome: string;
};

const RECORDS = wave4Species as Wave4Record[];

export const WAVE4_RAW_SPECIES: RawSpecies[] = RECORDS.map((record) => {
  const raw: Record<string, unknown> = { ...record };
  delete raw.notes;
  delete raw.biome;
  return raw as RawSpecies;
});

export const WAVE4_NOTES: Record<string, NaturalistNote> = Object.fromEntries(
  RECORDS.map((record) => [record.id, record.notes]),
);

export const WAVE4_RANGES: Record<string, RangeGeoJSON> = Object.fromEntries(
  RECORDS.map((record) => [record.id, record.range]),
);

export const WAVE4_BIOMES: Record<string, string> = Object.fromEntries(
  RECORDS.map((record) => [record.id, record.biome]),
);

export const WAVE4_SKIPPED_DUPLICATES = [
  "snowy-owl",
  "atlantic-puffin",
  "secretarybird",
  "shoebill",
  "kea",
  "wandering-albatross",
  "okapi",
  "platypus",
  "galapagos-marine-iguana",
  "komodo-dragon",
  "tuatara",
  "axolotl",
  "rafflesia",
] as const;
