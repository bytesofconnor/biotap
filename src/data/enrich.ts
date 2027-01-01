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
import { WAVE13_NOTES, WAVE13_RANGES } from "./species-wave13";
import { WAVE350_NOTES, WAVE350_RANGES } from "./species-wave350";
import { WAVE750_NOTES, WAVE750_RANGES } from "./species-wave750";
import { WAVE7_RANGES, applyWave7Science } from "./wave7";
import { applyWave18Polish } from "./wave18";

const NOTES = { ...NATURALIST_NOTES, ...WAVE4_NOTES, ...WAVE5_NOTES, ...WAVE6_NOTES, ...WAVE13_NOTES, ...WAVE350_NOTES, ...WAVE750_NOTES };
const RANGES = {
  ...ORGANIC_RANGES,
  ...WAVE4_RANGES,
  ...WAVE5_RANGES,
  ...WAVE6_RANGES,
  ...WAVE7_RANGES,
  ...WAVE13_RANGES,
  ...WAVE350_RANGES,
  ...WAVE750_RANGES,
};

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
    const lngs = ring.map((coord) => coord[0] ?? 0);
    const lats = ring.map((coord) => coord[1] ?? 0);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    for (let y = 1; y < 12; y++) {
      for (let x = 1; x < 12; x++) {
        const probe = {
          lng: minLng + ((maxLng - minLng) * x) / 12,
          lat: minLat + ((maxLat - minLat) * y) / 12,
        };
        if (pointInPolygon(probe, range)) return probe;
      }
    }
  }
  return centroid;
}

export function enrichSpecies(raw: RawSpecies): Species {
  const scientific = applyWave7Science(raw);
  const notes = NOTES[scientific.id];
  if (!notes) {
    throw new Error(`Missing naturalist notes for ${scientific.id}`);
  }
  const organic = RANGES[scientific.id];
  if (!organic) {
    throw new Error(`Missing organic range for ${scientific.id}`);
  }
  const range = repairRange(splitRangeAtAntimeridian(organic));
  if (!isOrganicRange(range, scientific.microEndemic)) {
    throw new Error(`Range for ${scientific.id} is not organic`);
  }
  const packMeta = packMetaFor(scientific.id, scientific.difficulty, scientific.taxon);
  return applyWave18Polish({
    ...scientific,
    range,
    centroid: resolveCentroid(range, scientific.centroid),
    packs: packMeta.packs,
    packDifficulty: packMeta.packDifficulty,
    fieldNote: {
      ...scientific.fieldNote,
      family: notes.family,
      order: notes.order,
      biome: notes.biome,
      climate: notes.climate,
      fieldCues: notes.fieldCues,
    },
  });
}

export function enrichCatalog(raw: RawSpecies[]): Species[] {
  return raw.map(enrichSpecies);
}
