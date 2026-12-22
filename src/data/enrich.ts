import { pointInPolygon, rangeCentroid } from "@/domain/geo";
import { polygonsOf } from "@/domain/range-shape";
import { repairRange } from "@/domain/range-geometry";
import { isOrganicRange, splitRangeAtAntimeridian } from "@/domain/range-shape";
import type { FieldNote, LngLat, RangeGeoJSON, Species } from "@/domain/types";
import { NATURALIST_NOTES } from "./naturalist";
import { ORGANIC_RANGES } from "./organic-ranges";
import { packMetaFor } from "./packMembership";
import { WAVE4_NOTES, WAVE4_RANGES } from "./wave4";
import { WAVE5_NOTES, WAVE5_RANGES } from "./wave5";
import { WAVE6_NOTES, WAVE6_RANGES } from "./wave6";

const NOTES = { ...NATURALIST_NOTES, ...WAVE4_NOTES, ...WAVE5_NOTES, ...WAVE6_NOTES };
const RANGES = { ...ORGANIC_RANGES, ...WAVE4_RANGES, ...WAVE5_RANGES, ...WAVE6_RANGES };

export type RawFieldNote = Omit<FieldNote, "family" | "order" | "biome" | "climate" | "fieldCues">;

export type RawSpecies = Omit<Species, "fieldNote" | "range" | "centroid"> & {
  fieldNote: RawFieldNote;
  range: RangeGeoJSON;
  centroid: LngLat;
};

function resolveCentroid(range: RangeGeoJSON, fallback: LngLat): LngLat {
  if (pointInPolygon(fallback, range)) return fallback;
  const centroid = rangeCentroid(range);
  if (pointInPolygon(centroid, range)) return centroid;
  for (const polygon of polygonsOf(range)) {
    const ring = polygon.coordinates[0] ?? [];
    let lng = 0;
    let lat = 0;
    let count = 0;
    for (const coord of ring.slice(0, -1)) {
      lng += coord[0] ?? 0;
      lat += coord[1] ?? 0;
      count += 1;
    }
    if (count === 0) continue;
    const candidate = { lng: lng / count, lat: lat / count };
    if (pointInPolygon(candidate, range)) return candidate;
    for (const coord of ring) {
      const nudged = {
        lng: ((coord[0] ?? 0) + candidate.lng) / 2,
        lat: ((coord[1] ?? 0) + candidate.lat) / 2,
      };
      if (pointInPolygon(nudged, range)) return nudged;
    }
  }
  return centroid;
}

export function enrichSpecies(raw: RawSpecies): Species {
  const notes = NOTES[raw.id];
  if (!notes) {
    throw new Error(`Missing naturalist notes for ${raw.id}`);
  }
  const organic = RANGES[raw.id];
  if (!organic) {
    throw new Error(`Missing organic range for ${raw.id}`);
  }
  const range = repairRange(splitRangeAtAntimeridian(organic));
  if (!isOrganicRange(range, raw.microEndemic)) {
    throw new Error(`Range for ${raw.id} is not organic`);
  }
  const packMeta = packMetaFor(raw.id, raw.difficulty, raw.taxon);
  return {
    ...raw,
    range,
    centroid: resolveCentroid(range, raw.centroid),
    packs: packMeta.packs,
    packDifficulty: packMeta.packDifficulty,
    fieldNote: {
      ...raw.fieldNote,
      family: notes.family,
      order: notes.order,
      biome: notes.biome,
      climate: notes.climate,
      fieldCues: notes.fieldCues,
    },
  };
}

export function enrichCatalog(raw: RawSpecies[]): Species[] {
  return raw.map(enrichSpecies);
}
