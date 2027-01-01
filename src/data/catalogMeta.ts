import speciesIds from "./species-ids.json";

const IDS = speciesIds as string[];

/** Catalog size and ids for shell UI that should not load full species records. */
export const SPECIES_IDS = IDS;
export const SPECIES_COUNT = IDS.length;
export const SPECIES_ID_SET = new Set(IDS);
