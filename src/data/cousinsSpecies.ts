import cousinsSpecies from "./cousins-species.json";

export type CousinsSpecimen = {
  id: string;
  commonName: string;
  binomial: string;
  taxon: string;
  realm: string;
  conservation: string;
  fieldHook: string;
  fieldNote: {
    family: string;
    order: string;
    biome: string;
  };
  media: {
    model3dUrl?: string;
    photoUrl: string;
  };
};

type CousinsSpeciesRecord = {
  id: string;
  commonName: string;
  binomial: string;
  taxon: string;
  realm: string;
  conservation: string;
  fieldHook: string;
  family: string;
  order: string;
  biome: string;
  model3dUrl: string | null;
  photoUrl: string;
};

const RECORDS = cousinsSpecies as CousinsSpeciesRecord[];

export const COUSINS_SPECIES: CousinsSpecimen[] = RECORDS.map((record) => ({
  id: record.id,
  commonName: record.commonName,
  binomial: record.binomial,
  taxon: record.taxon,
  realm: record.realm,
  conservation: record.conservation,
  fieldHook: record.fieldHook,
  fieldNote: {
    family: record.family,
    order: record.order,
    biome: record.biome,
  },
  media: {
    ...(record.model3dUrl ? { model3dUrl: record.model3dUrl } : {}),
    photoUrl: record.photoUrl,
  },
}));

export const COUSINS_SPECIES_BY_ID: Record<string, CousinsSpecimen> = Object.fromEntries(
  COUSINS_SPECIES.map((species) => [species.id, species]),
);

export function getCousinsSpecies(id: string): CousinsSpecimen {
  const species = COUSINS_SPECIES_BY_ID[id];
  if (!species) {
    throw new Error(`Unknown species: ${id}`);
  }
  return species;
}
