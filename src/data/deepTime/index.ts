import catalog from "./catalog.json";
import type { DeepTimePack, DeepTimeSpecies } from "@/domain/deepTime";

type CatalogPayload = {
  generatedFrom: string;
  species: DeepTimeSpecies[];
  dropped: Array<{ name: string; reason: string }>;
  count: number;
};

const PAYLOAD = catalog as CatalogPayload;

export const DEEP_TIME_SPECIES: DeepTimeSpecies[] = PAYLOAD.species;
export const DEEP_TIME_DROPPED = PAYLOAD.dropped;
export const DEEP_TIME_COUNT = PAYLOAD.species.length;

const BY_ID = new Map(DEEP_TIME_SPECIES.map((species) => [species.id, species]));

export function getDeepTimeSpecies(id: string): DeepTimeSpecies | undefined {
  return BY_ID.get(id);
}

export function deepTimePool(): Array<{ id: string; pack: DeepTimePack }> {
  return DEEP_TIME_SPECIES.map((species) => ({ id: species.id, pack: species.pack }));
}

export function deepTimePackSpecies(pack: DeepTimePack): DeepTimeSpecies[] {
  return DEEP_TIME_SPECIES.filter((species) => species.pack === pack);
}
