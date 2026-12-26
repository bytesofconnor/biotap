import {
  DEFAULT_FIELD_DOSSIER,
  sanitizeFieldDossier,
  type FieldDossier,
} from "@/domain/fieldDossier";
import { DEFAULT_DISPLAY_NAME, loadDisplayName, saveDisplayName } from "@/lib/storage";

export const FIELD_DOSSIER_KEY = "biotap:v1:fieldDossier";

function canUseDom(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadFieldDossier(): FieldDossier {
  const displayName = canUseDom() ? loadDisplayName() : DEFAULT_DISPLAY_NAME;
  if (!canUseDom()) return { ...DEFAULT_FIELD_DOSSIER, displayName };
  try {
    const raw = window.localStorage.getItem(FIELD_DOSSIER_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<FieldDossier>) : {};
    return sanitizeFieldDossier({ ...parsed, displayName: parsed.displayName || displayName });
  } catch {
    return sanitizeFieldDossier({ displayName });
  }
}

export function saveFieldDossier(input: Partial<FieldDossier>): FieldDossier {
  const next = sanitizeFieldDossier({ ...loadFieldDossier(), ...input });
  saveDisplayName(next.displayName);
  if (canUseDom()) {
    window.localStorage.setItem(FIELD_DOSSIER_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("biotap-storage"));
  }
  return next;
}

export function clearFieldDossier(): void {
  if (!canUseDom()) return;
  window.localStorage.removeItem(FIELD_DOSSIER_KEY);
  window.localStorage.removeItem("biotap:v1:displayName");
  window.dispatchEvent(new Event("biotap-storage"));
}
