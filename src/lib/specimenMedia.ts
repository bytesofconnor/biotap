import type { Species } from "@/domain/types";
import { safeImageSrc } from "@/lib/safeUrl";

export type SpecimenStageView = "3d" | "plate" | "photo";

export function specimenCutoutUrl(species: Species): string | null {
  const candidate = species.media.cutoutUrl;
  if (!candidate) return null;
  const safe = safeImageSrc(candidate);
  if (!safe || !safe.startsWith("/cutouts/") || safe.includes("..") || !safe.endsWith(".webp")) return null;
  return safe;
}

export function defaultSpecimenView(species: Species): SpecimenStageView {
  if (species.media.model3dUrl) return "3d";
  if (specimenCutoutUrl(species)) return "plate";
  return "photo";
}

export function specimenTogglePrimary(species: Species): "3d" | "plate" | null {
  if (species.media.model3dUrl) return "3d";
  if (specimenCutoutUrl(species)) return "plate";
  return null;
}
