import { SPECIMEN_CUTOUTS } from "@/data/specimenCutouts";
import type { Species } from "@/domain/types";
import { safeImageSrc } from "@/lib/safeUrl";

export type SpecimenStageView = "3d" | "plate" | "photo";

export type SpecimenCutoutRecord = {
  speciesId: string;
  file: string;
  /** Catalog photo the cutout was traced from, when known. */
  sourcePhotoUrl?: string;
  /** False only when the plate is a different image from the habitat photo. */
  derivedFromPhoto?: boolean;
};

export function specimenCutoutUrl(species: Species): string | null {
  const candidate = species.media.cutoutUrl;
  if (!candidate) return null;
  const safe = safeImageSrc(candidate);
  if (!safe || !safe.startsWith("/cutouts/") || safe.includes("..") || !safe.endsWith(".webp")) return null;
  return safe;
}

export function specimenCutoutRecord(speciesId: string): SpecimenCutoutRecord | null {
  return SPECIMEN_CUTOUTS[speciesId] ?? null;
}

/**
 * Cutout plates are generated from the catalog photo unless a manifest record
 * names a different source. Ambiguous records default to derived-from-photo.
 */
export function specimenPlateDerivedFromPhoto(species: Species): boolean {
  if (!specimenCutoutUrl(species)) return false;
  const record = specimenCutoutRecord(species.id);
  if (!record) return true;
  if (record.derivedFromPhoto === false) return false;
  const source = record.sourcePhotoUrl?.trim();
  if (!source) return true;
  return source === species.media.photoUrl || source === species.media.photoThumbUrl;
}

export function defaultSpecimenView(species: Species): SpecimenStageView {
  if (species.media.model3dUrl) return "3d";
  if (specimenCutoutUrl(species)) return "plate";
  return "photo";
}

/** Toggle only when Photo is a genuinely different view (3D, or a plate from another source). */
export function specimenTogglePrimary(species: Species): "3d" | "plate" | null {
  if (species.media.model3dUrl) return "3d";
  if (specimenCutoutUrl(species) && !specimenPlateDerivedFromPhoto(species)) return "plate";
  return null;
}

export function specimenPhotoCreditLine(species: Species): string {
  return species.media.photoCredit.trim();
}
