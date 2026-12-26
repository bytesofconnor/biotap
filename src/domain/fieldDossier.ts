import { TAXON_GROUPS, WWF_REALMS, type BiogeographicRealm, type TaxonGroup } from "./types";
import {
  FIELD_ACCENTS,
  GROUP_EMBLEMS,
  isFieldAccent,
  isGroupEmblem,
  normalizeFieldAccent,
  normalizeGroupEmblem,
  type FieldAccent,
  type GroupEmblem,
} from "./groups";

export const BIO_MAX = 140;
export const DOSSIER_DISPLAY_NAME_MAX = 32;

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;
const EMAIL_LIKE_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type FieldDossier = {
  displayName: string;
  bio: string;
  homeRealm: BiogeographicRealm | "";
  favoriteTaxon: TaxonGroup | "";
  avatarEmblem: GroupEmblem;
  avatarColor: FieldAccent;
};

export const DEFAULT_FIELD_DOSSIER: FieldDossier = {
  displayName: "Naturalist",
  bio: "",
  homeRealm: "",
  favoriteTaxon: "",
  avatarEmblem: "compass",
  avatarColor: "brass",
};

export function sanitizeDossierDisplayName(value: string | null | undefined): string {
  const cleaned = (value ?? "").replace(CONTROL_CHARS_RE, "").replace(/\s+/g, " ").trim();
  if (!cleaned || EMAIL_LIKE_RE.test(cleaned)) return DEFAULT_FIELD_DOSSIER.displayName;
  return cleaned.slice(0, DOSSIER_DISPLAY_NAME_MAX);
}

export function sanitizeBio(value: string | null | undefined): string {
  return (value ?? "").replace(CONTROL_CHARS_RE, "").replace(/\s+/g, " ").trim().slice(0, BIO_MAX);
}

export function isHomeRealm(value: string | null | undefined): value is BiogeographicRealm {
  return Boolean(value) && (WWF_REALMS as readonly string[]).includes(value!);
}

export function isFavoriteTaxon(value: string | null | undefined): value is TaxonGroup {
  return Boolean(value) && (TAXON_GROUPS as readonly string[]).includes(value!);
}

export function normalizeHomeRealm(value: string | null | undefined): BiogeographicRealm | "" {
  return isHomeRealm(value) ? value : "";
}

export function normalizeFavoriteTaxon(value: string | null | undefined): TaxonGroup | "" {
  return isFavoriteTaxon(value) ? value : "";
}

export function sanitizeFieldDossier(input: Partial<FieldDossier> | null | undefined): FieldDossier {
  return {
    displayName: sanitizeDossierDisplayName(input?.displayName),
    bio: sanitizeBio(input?.bio),
    homeRealm: normalizeHomeRealm(input?.homeRealm),
    favoriteTaxon: normalizeFavoriteTaxon(input?.favoriteTaxon),
    avatarEmblem: normalizeGroupEmblem(input?.avatarEmblem),
    avatarColor: normalizeFieldAccent(input?.avatarColor),
  };
}

export function validateFieldDossierPatch(input: {
  displayName?: string;
  bio?: string;
  homeRealm?: string;
  favoriteTaxon?: string;
  avatarEmblem?: string;
  avatarColor?: string;
}): FieldDossier {
  if (input.bio != null && input.bio.replace(/\s+/g, " ").trim().length > BIO_MAX) {
    throw new Error(`Field notes can be up to ${BIO_MAX} characters.`);
  }
  if (input.homeRealm && !isHomeRealm(input.homeRealm)) {
    throw new Error("Choose a home realm from the eight Field Atlas regions.");
  }
  if (input.favoriteTaxon && !isFavoriteTaxon(input.favoriteTaxon)) {
    throw new Error("Choose a favorite taxon from the Field Atlas list.");
  }
  if (input.avatarEmblem && !isGroupEmblem(input.avatarEmblem)) {
    throw new Error("Choose a Field Emblem from the badge list.");
  }
  if (input.avatarColor && !isFieldAccent(input.avatarColor)) {
    throw new Error("Choose a Field Atlas accent color.");
  }
  return sanitizeFieldDossier({
    displayName: input.displayName,
    bio: input.bio,
    homeRealm: input.homeRealm as FieldDossier["homeRealm"],
    favoriteTaxon: input.favoriteTaxon as FieldDossier["favoriteTaxon"],
    avatarEmblem: input.avatarEmblem as FieldDossier["avatarEmblem"],
    avatarColor: input.avatarColor as FieldDossier["avatarColor"],
  });
}

export { FIELD_ACCENTS, GROUP_EMBLEMS };
