export type SpecimenModelRecord = {
  speciesId: string;
  file: string;
  bytes: number;
};

/** Exact-species CC0 Meshopt+WebP pilots. Unmatched GLBs stay unwired. */
export const SPECIMEN_MODELS: Record<string, SpecimenModelRecord> = {
  "snow-leopard": { speciesId: "snow-leopard", file: "snow-leopard.b5bf423f.glb", bytes: 351940 },
  "arctic-fox": { speciesId: "arctic-fox", file: "arctic-fox.4b671ab5.glb", bytes: 548756 },
  capybara: { speciesId: "capybara", file: "capybara.2c89541f.glb", bytes: 490700 },
  "bald-eagle": { speciesId: "bald-eagle", file: "bald-eagle.feee6331.glb", bytes: 416436 },
};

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
