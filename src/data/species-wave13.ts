import type { RangeGeoJSON } from "@/domain/types";
import type { NaturalistNote } from "./naturalist";
import type { RawSpecies } from "./enrich";
import wave13Species from "./wave13-species.json";

type Wave13Record = RawSpecies & {
  notes: NaturalistNote;
  biome: string;
  driverId?: string;
};

const RECORDS = wave13Species as Wave13Record[];

export const WAVE13_RAW_SPECIES: RawSpecies[] = RECORDS.map((record) => {
  const raw: Record<string, unknown> = { ...record };
  delete raw.notes;
  delete raw.biome;
  delete raw.clue;
  delete raw.habitatHint;
  delete raw.earthForce;
  delete raw.fieldNoteText;
  delete raw.verification;
  delete raw.provenance;
  delete raw.tier;
  return raw as RawSpecies;
});

export const WAVE13_NOTES: Record<string, NaturalistNote> = Object.fromEntries(
  RECORDS.map((record) => [record.id, record.notes]),
);

export const WAVE13_RANGES: Record<string, RangeGeoJSON> = Object.fromEntries(
  RECORDS.map((record) => [record.id, record.range]),
);

export const WAVE13_BIOMES: Record<string, string> = Object.fromEntries(
  RECORDS.map((record) => [record.id, record.biome]),
);

export const WAVE13_DRIVER_IDS: Record<string, string> = Object.fromEntries(
  RECORDS.filter((record) => record.driverId).map((record) => [record.id, record.driverId as string]),
);
