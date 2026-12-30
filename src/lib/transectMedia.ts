import type { Species } from "@/domain/types";
import {
  defaultSpecimenView,
  specimenCutoutUrl,
  specimenTogglePrimary,
  type SpecimenStageView,
} from "@/lib/specimenMedia";

export type TransectSpecimenView = SpecimenStageView;

export function transectCutoutUrl(species: Species): string | null {
  return specimenCutoutUrl(species);
}

export function defaultTransectView(species: Species): TransectSpecimenView {
  return defaultSpecimenView(species);
}

export function transectTogglePrimary(species: Species): "3d" | "plate" | null {
  return specimenTogglePrimary(species);
}
