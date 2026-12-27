import type { Species } from "@/domain/types";
import { safeImageSrc } from "@/lib/safeUrl";

export type TransectSpecimenView = "3d" | "plate" | "photo";

type SpeciesMediaWithCutout = Species["media"] & {
  cutoutUrl?: string;
};

type SpeciesWithCutout = Species & {
  cutoutUrl?: string;
  media: SpeciesMediaWithCutout;
};

/**
 * Optional 2D cutout field plate. Species records may carry `cutoutUrl` on the
 * record or on `media`; `/cutouts/<slug>.webp` is the future shipped path.
 * Missing files are not probed, so Practice never flashes a 404 plate.
 */
export function transectCutoutUrl(species: Species): string | null {
  const record = species as SpeciesWithCutout;
  const candidate = record.media.cutoutUrl ?? record.cutoutUrl;
  return candidate ? safeImageSrc(candidate) : null;
}

export function defaultTransectView(species: Species): TransectSpecimenView {
  if (species.media.model3dUrl) return "3d";
  if (transectCutoutUrl(species)) return "plate";
  return "photo";
}

export function transectTogglePrimary(species: Species): "3d" | "plate" | null {
  if (species.media.model3dUrl) return "3d";
  if (transectCutoutUrl(species)) return "plate";
  return null;
}
