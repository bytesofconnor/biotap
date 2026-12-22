import type { RangeGeoJSON } from "@/domain/types";
import type { NaturalistNote } from "./naturalist";
import type { RawSpecies } from "./enrich";
import wave5Species from "./wave5-species.json";

type Wave5Record = RawSpecies & {
  notes: NaturalistNote;
  biome: string;
  driverId?: string;
};

const RECORDS = wave5Species as Wave5Record[];

export const WAVE5_RAW_SPECIES: RawSpecies[] = RECORDS.map((record) => {
  const raw: Record<string, unknown> = { ...record };
  delete raw.notes;
  delete raw.biome;
  return raw as RawSpecies;
});

export const WAVE5_NOTES: Record<string, NaturalistNote> = Object.fromEntries(
  RECORDS.map((record) => [record.id, record.notes]),
);

export const WAVE5_RANGES: Record<string, RangeGeoJSON> = Object.fromEntries(
  RECORDS.map((record) => [record.id, record.range]),
);

export const WAVE5_BIOMES: Record<string, string> = Object.fromEntries(
  RECORDS.map((record) => [record.id, record.biome]),
);

export const WAVE5_SKIPPED_DUPLICATES = ["welwitschia"] as const;
