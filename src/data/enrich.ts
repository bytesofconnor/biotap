import { pointInPolygon, rangeCentroid } from "@/domain/geo";
import { polygonsOf } from "@/domain/range-shape";
import { repairRange } from "@/domain/range-geometry";
import { isOrganicRange, splitRangeAtAntimeridian } from "@/domain/range-shape";
import type { FieldNote, LngLat, RangeGeoJSON, Species } from "@/domain/types";
import { NATURALIST_NOTES } from "./naturalist";
import { ORGANIC_RANGES } from "./organic-ranges";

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
  const notes = NATURALIST_NOTES[raw.id];
  if (!notes) {
    throw new Error(`Missing naturalist notes for ${raw.id}`);
  }
  const organic = ORGANIC_RANGES[raw.id];
  if (!organic) {
    throw new Error(`Missing organic range for ${raw.id}`);
  }
  const range = repairRange(splitRangeAtAntimeridian(organic));
  if (!isOrganicRange(range, raw.microEndemic)) {
    throw new Error(`Range for ${raw.id} is not organic`);
  }
  return {
    ...raw,
    range,
    centroid: resolveCentroid(range, raw.centroid),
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
