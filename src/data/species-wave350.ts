import type { RangeGeoJSON } from "@/domain/types";
import type { WhyHereDriverId } from "@/domain/whyHereQuiz";
import type { NaturalistNote } from "./naturalist";
import type { RawSpecies } from "./enrich";
import wave350Species from "./wave350-species.json";

type Wave350Record = RawSpecies & {
  notes: NaturalistNote;
  biome?: string;
  whyHereDriver: WhyHereDriverId;
  photoWidth: number;
  photoHeight: number;
  driverId?: string;
};

const RECORDS = wave350Species as Wave350Record[];

export const WAVE350_SPECIES_IDS = new Set(RECORDS.map((record) => record.id));

export const WAVE350_RAW_SPECIES: RawSpecies[] = RECORDS.map((record) => {
  const raw: Record<string, unknown> = { ...record };
  delete raw.notes;
  delete raw.biome;
  delete raw.whyHereDriver;
  delete raw.photoWidth;
  delete raw.photoHeight;
  return raw as RawSpecies;
});

export const WAVE350_NOTES: Record<string, NaturalistNote> = Object.fromEntries(
  RECORDS.map((record) => [record.id, record.notes]),
);

export const WAVE350_RANGES: Record<string, RangeGeoJSON> = Object.fromEntries(
  RECORDS.map((record) => [record.id, record.range]),
);

export const WAVE350_BIOMES: Record<string, string> = Object.fromEntries(
  RECORDS.filter((record) => record.biome).map((record) => [record.id, record.biome as string]),
);

export const WAVE350_WHY_HERE: Record<string, WhyHereDriverId> = Object.fromEntries(
  RECORDS.map((record) => [record.id, record.whyHereDriver]),
);

export const WAVE350_PHOTO_FRAMING: Record<string, { width: number; height: number; focusX: number; focusY: number }> =
  Object.fromEntries(
    RECORDS.map((record) => [
      record.id,
      {
        width: record.photoWidth,
        height: record.photoHeight,
        focusX: 50,
        focusY: record.photoHeight > record.photoWidth ? 32 : 45,
      },
    ]),
  );
