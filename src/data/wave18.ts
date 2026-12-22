import { pointInPolygon } from "@/domain/geo";
import { repairRange } from "@/domain/range-geometry";
import { isOrganicRange } from "@/domain/range-shape";
import type { BiogeographicRealm, ConservationStatus, LngLat, RangeGeoJSON, Species } from "@/domain/types";
import polish from "./wave18-polish.json";

type SpeciesPatch = {
  fieldHook?: string;
  biome?: string;
  climate?: string;
  habitat?: string;
  biomeCue?: string;
  elevation?: string;
  evolutionaryStory?: string;
  body?: string;
  photoUrl?: string;
  photoThumbUrl?: string;
  photoCredit?: string;
  photoLicense?: string;
  binomial?: string;
  realm?: BiogeographicRealm;
  conservation?: ConservationStatus;
};

type RangePatch = {
  range?: RangeGeoJSON;
  centroid?: LngLat;
  congoHole?: boolean;
};

const SPECIES_PATCHES = polish.species as Record<string, SpeciesPatch>;
const RANGE_PATCHES = polish.ranges as Record<string, RangePatch>;

const CONGO_HOLE: number[][] = [
  [16.2, 3.6],
  [20.0, 4.2],
  [24.5, 3.8],
  [28.4, 2.4],
  [29.2, -0.4],
  [28.0, -3.6],
  [24.2, -4.8],
  [19.6, -4.4],
  [16.4, -2.6],
  [15.6, 0.6],
  [16.2, 3.6],
];

function withCongoHole(range: RangeGeoJSON): RangeGeoJSON {
  if (range.type === "Polygon") {
    return { type: "Polygon", coordinates: [range.coordinates[0] ?? [], CONGO_HOLE] };
  }
  return {
    type: "MultiPolygon",
    coordinates: range.coordinates.map((polygon, index) => (index === 0 ? [polygon[0] ?? [], CONGO_HOLE] : polygon)),
  };
}

function resolvePatchedCentroid(range: RangeGeoJSON, fallback: LngLat): LngLat {
  if (pointInPolygon(fallback, range)) return fallback;
  return fallback;
}

export function applyWave18Polish(species: Species): Species {
  const patch = SPECIES_PATCHES[species.id] ?? {};
  const rangePatch = RANGE_PATCHES[species.id];
  let range = species.range;
  if (rangePatch?.range) {
    range = repairRange(rangePatch.range);
  } else if (rangePatch?.congoHole) {
    range = repairRange(withCongoHole(species.range));
  }
  if (rangePatch && !isOrganicRange(range, species.microEndemic)) {
    throw new Error(`Wave 18 range for ${species.id} is not organic`);
  }
  const centroid = rangePatch?.centroid
    ? resolvePatchedCentroid(range, rangePatch.centroid)
    : species.centroid;
  if (rangePatch && !pointInPolygon(centroid, range)) {
    throw new Error(`Wave 18 centroid for ${species.id} is outside the patched range`);
  }

  const binomial = patch.binomial ?? species.binomial;
  const realm = patch.realm ?? species.realm;
  return {
    ...species,
    binomial,
    realm,
    conservation: patch.conservation ?? species.conservation,
    fieldHook: patch.fieldHook ?? species.fieldHook,
    biomeCue: patch.biomeCue ?? species.biomeCue,
    range,
    centroid: rangePatch ? centroid : species.centroid,
    media: {
      ...species.media,
      photoUrl: patch.photoUrl ?? species.media.photoUrl,
      photoThumbUrl: patch.photoThumbUrl ?? species.media.photoThumbUrl,
      photoCredit: patch.photoCredit ?? species.media.photoCredit,
      photoLicense: patch.photoLicense ?? species.media.photoLicense,
    },
    fieldNote: {
      ...species.fieldNote,
      binomial,
      realm,
      habitat: patch.habitat ?? species.fieldNote.habitat,
      elevation: patch.elevation ?? species.fieldNote.elevation,
      evolutionaryStory: patch.evolutionaryStory ?? species.fieldNote.evolutionaryStory,
      body: patch.body ?? species.fieldNote.body,
      biome: patch.biome ?? species.fieldNote.biome,
      climate: patch.climate ?? species.fieldNote.climate,
    },
  };
}
