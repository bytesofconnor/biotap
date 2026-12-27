import { SPECIES_BY_ID } from "@/data";
import { SPECIMEN_MODEL_IDS, SPECIMEN_MODELS, specimenModelUrl } from "@/data/specimenModels";
import type { AtlasEntry } from "@/domain/types";
import {
  DEFAULT_SIGNATURE_SPECIES_ID,
  type AvatarMode,
  type FieldDossier,
} from "@/domain/fieldDossier";

export type SignatureSpeciesChoice = {
  id: string;
  commonName: string;
  taxon: string;
  realm: string;
  photoThumbUrl: string;
  discovered: boolean;
};

export function hasSignatureModel(speciesId: string | null | undefined): boolean {
  return Boolean(speciesId && SPECIMEN_MODELS[speciesId] && SPECIES_BY_ID[speciesId]);
}

export function discoveredSignatureSpeciesIds(atlas: AtlasEntry[]): string[] {
  return atlas
    .map((entry) => entry.speciesId)
    .filter((id) => hasSignatureModel(id));
}

export function pickDefaultSignatureSpeciesId(atlas: AtlasEntry[]): string {
  const discovered = atlas
    .filter((entry) => hasSignatureModel(entry.speciesId))
    .sort((a, b) => b.bestPercent - a.bestPercent || b.discoveredAt.localeCompare(a.discoveredAt));
  return discovered[0]?.speciesId ?? DEFAULT_SIGNATURE_SPECIES_ID;
}

export function resolveProfileAvatar(dossier: FieldDossier, atlas: AtlasEntry[]): {
  mode: AvatarMode;
  speciesId: string | null;
} {
  if (dossier.avatarMode === "emblem") {
    return { mode: "emblem", speciesId: null };
  }
  if (hasSignatureModel(dossier.signatureSpeciesId)) {
    return { mode: "species", speciesId: dossier.signatureSpeciesId };
  }
  const fallback = pickDefaultSignatureSpeciesId(atlas);
  if (hasSignatureModel(fallback)) {
    return { mode: "species", speciesId: fallback };
  }
  return { mode: "emblem", speciesId: null };
}

export function listSignatureSpeciesChoices(atlas: AtlasEntry[]): SignatureSpeciesChoice[] {
  const discovered = new Set(discoveredSignatureSpeciesIds(atlas));
  const pool = SPECIMEN_MODEL_IDS.filter((id) => SPECIES_BY_ID[id]);
  const choices: SignatureSpeciesChoice[] = [];
  for (const id of pool) {
    const species = SPECIES_BY_ID[id];
    if (!species) continue;
    choices.push({
      id,
      commonName: species.commonName,
      taxon: species.taxon,
      realm: species.realm,
      photoThumbUrl: species.media.photoThumbUrl || species.media.photoUrl,
      discovered: discovered.has(id),
    });
  }
  return choices.sort(
    (a, b) => Number(b.discovered) - Number(a.discovered) || a.commonName.localeCompare(b.commonName),
  );
}

export function signatureSpeciesModelUrl(speciesId: string): string | undefined {
  return specimenModelUrl(speciesId);
}
