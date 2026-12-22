import type { RangeGeoJSON } from "@/domain/types";
import type { NaturalistNote } from "./naturalist";
import type { RawSpecies } from "./enrich";
import wave6Species from "./wave6-species.json";

type Wave6Record = RawSpecies & {
  notes: NaturalistNote;
  biome: string;
  driverId?: string;
};

const RECORDS = wave6Species as Wave6Record[];

export const WAVE6_RAW_SPECIES: RawSpecies[] = RECORDS.map((record) => {
  const raw: Record<string, unknown> = { ...record };
  delete raw.notes;
  delete raw.biome;
  return raw as RawSpecies;
});

export const WAVE6_NOTES: Record<string, NaturalistNote> = Object.fromEntries(
  RECORDS.map((record) => [record.id, record.notes]),
);

export const WAVE6_RANGES: Record<string, RangeGeoJSON> = Object.fromEntries(
  RECORDS.map((record) => [record.id, record.range]),
);

export const WAVE6_BIOMES: Record<string, string> = Object.fromEntries(
  RECORDS.map((record) => [record.id, record.biome]),
);
