export type SpecimenModelRecord = {
  speciesId: string;
  file: string;
  bytes: number;
};

/** Exact-species CC0 Meshopt+WebP models. Unmatched GLBs stay unwired. */
export const SPECIMEN_MODELS: Record<string, SpecimenModelRecord> = {
  "snow-leopard": { speciesId: "snow-leopard", file: "snow-leopard.b5bf423f.glb", bytes: 351940 },
  "arctic-fox": { speciesId: "arctic-fox", file: "arctic-fox.4b671ab5.glb", bytes: 548756 },
  capybara: { speciesId: "capybara", file: "capybara.2c89541f.glb", bytes: 490700 },
  "bald-eagle": { speciesId: "bald-eagle", file: "bald-eagle.feee6331.glb", bytes: 416436 },
  "emperor-penguin": { speciesId: "emperor-penguin", file: "emperor-penguin.4c4424ba.glb", bytes: 237444 },
  axolotl: { speciesId: "axolotl", file: "axolotl.fd6ef3be.glb", bytes: 268312 },
  "red-panda": { speciesId: "red-panda", file: "red-panda.2b42cbf9.glb", bytes: 296148 },
  "giant-panda": { speciesId: "giant-panda", file: "giant-panda.0fc9f46c.glb", bytes: 228788 },
  "polar-bear": { speciesId: "polar-bear", file: "polar-bear.9b309e89.glb", bytes: 333832 },
  "bengal-tiger": { speciesId: "bengal-tiger", file: "bengal-tiger.08be28c3.glb", bytes: 290584 },
  "african-bush-elephant": { speciesId: "african-bush-elephant", file: "african-bush-elephant.609983a9.glb", bytes: 242788 },
  "mountain-gorilla": { speciesId: "mountain-gorilla", file: "mountain-gorilla.562b14c1.glb", bytes: 250844 },
  "red-kangaroo": { speciesId: "red-kangaroo", file: "red-kangaroo.b73002e2.glb", bytes: 298480 },
  "scarlet-macaw": { speciesId: "scarlet-macaw", file: "scarlet-macaw.913ac18e.glb", bytes: 304852 },
  "snowy-owl": { speciesId: "snowy-owl", file: "snowy-owl.1da3d300.glb", bytes: 290608 },
  "grizzly-bear": { speciesId: "grizzly-bear", file: "grizzly-bear.ea8548ca.glb", bytes: 319320 },
  jaguar: { speciesId: "jaguar", file: "jaguar.134bf2f9.glb", bytes: 296516 },
  "saltwater-crocodile": { speciesId: "saltwater-crocodile", file: "saltwater-crocodile.829e5bd6.glb", bytes: 335492 },
};

/** Models eagerly precached on service-worker install (keep this small). */
export const SPECIMEN_INSTALL_MODEL_IDS = [
  "snow-leopard",
  "arctic-fox",
  "capybara",
  "bald-eagle",
] as const;

export const SPECIMEN_MODEL_IDS = Object.keys(SPECIMEN_MODELS);

export function specimenModelUrl(speciesId: string): string | undefined {
  const record = SPECIMEN_MODELS[speciesId];
  return record ? `/models/${record.file}` : undefined;
}

export function specimenPreviewQueue(startId?: string): string[] {
  const ids = SPECIMEN_MODEL_IDS.filter((id) => SPECIMEN_MODELS[id]);
  if (!startId || !ids.includes(startId)) return ids;
  return [startId, ...ids.filter((id) => id !== startId)];
}
