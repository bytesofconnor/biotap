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
export const DEFAULT_SIGNATURE_SPECIES_ID = "snow-leopard";

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;
const EMAIL_LIKE_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SPECIES_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const AVATAR_MODES = ["species", "emblem"] as const;
export type AvatarMode = (typeof AVATAR_MODES)[number];

export type FieldDossier = {
  displayName: string;
  bio: string;
  homeRealm: BiogeographicRealm | "";
  favoriteTaxon: TaxonGroup | "";
  avatarEmblem: GroupEmblem;
  avatarColor: FieldAccent;
  avatarMode: AvatarMode;
  signatureSpeciesId: string;
};

export const DEFAULT_FIELD_DOSSIER: FieldDossier = {
  displayName: "Naturalist",
  bio: "",
  homeRealm: "",
  favoriteTaxon: "",
  avatarEmblem: "compass",
  avatarColor: "brass",
  avatarMode: "species",
  signatureSpeciesId: DEFAULT_SIGNATURE_SPECIES_ID,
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

export function isAvatarMode(value: string | null | undefined): value is AvatarMode {
  return value === "species" || value === "emblem";
}

export function normalizeAvatarMode(value: string | null | undefined): AvatarMode {
  return isAvatarMode(value) ? value : DEFAULT_FIELD_DOSSIER.avatarMode;
}

export function isSignatureSpeciesId(value: string | null | undefined): boolean {
  return Boolean(value) && SPECIES_ID_RE.test(value!) && value!.length <= 80;
}

export function normalizeSignatureSpeciesId(value: string | null | undefined): string {
  return isSignatureSpeciesId(value) ? value! : DEFAULT_SIGNATURE_SPECIES_ID;
}

export function sanitizeFieldDossier(input: Partial<FieldDossier> | null | undefined): FieldDossier {
  return {
    displayName: sanitizeDossierDisplayName(input?.displayName),
    bio: sanitizeBio(input?.bio),
    homeRealm: normalizeHomeRealm(input?.homeRealm),
    favoriteTaxon: normalizeFavoriteTaxon(input?.favoriteTaxon),
    avatarEmblem: normalizeGroupEmblem(input?.avatarEmblem),
    avatarColor: normalizeFieldAccent(input?.avatarColor),
    avatarMode: normalizeAvatarMode(input?.avatarMode),
    signatureSpeciesId: normalizeSignatureSpeciesId(input?.signatureSpeciesId),
  };
}

export function validateFieldDossierPatch(input: {
  displayName?: string;
  bio?: string;
  homeRealm?: string;
  favoriteTaxon?: string;
  avatarEmblem?: string;
  avatarColor?: string;
  avatarMode?: string;
  signatureSpeciesId?: string;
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
  if (input.avatarMode && !isAvatarMode(input.avatarMode)) {
    throw new Error("Choose a Signature Species or a classic Field Emblem.");
  }
  if (input.signatureSpeciesId && !isSignatureSpeciesId(input.signatureSpeciesId)) {
    throw new Error("Choose a Signature Species from the Field Atlas 3D collection.");
  }
  return sanitizeFieldDossier({
    displayName: input.displayName,
    bio: input.bio,
    homeRealm: input.homeRealm as FieldDossier["homeRealm"],
    favoriteTaxon: input.favoriteTaxon as FieldDossier["favoriteTaxon"],
    avatarEmblem: input.avatarEmblem as FieldDossier["avatarEmblem"],
    avatarColor: input.avatarColor as FieldDossier["avatarColor"],
    avatarMode: input.avatarMode as FieldDossier["avatarMode"],
    signatureSpeciesId: input.signatureSpeciesId,
  });
}

export { FIELD_ACCENTS, GROUP_EMBLEMS };
