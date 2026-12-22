import type { BiogeographicRealm } from "@/domain/types";
import { WWF_REALMS } from "@/domain/types";

const REALM_ALIASES: Record<string, BiogeographicRealm> = {
  Palearctic: "Palearctic",
  Nearctic: "Nearctic",
  Neotropic: "Neotropical",
  Neotropical: "Neotropical",
  Afrotropic: "Afrotropical",
  Afrotropical: "Afrotropical",
  Indomalaya: "Indomalayan",
  Indomalayan: "Indomalayan",
  Australasia: "Australasian",
  Australasian: "Australasian",
  Antarctic: "Antarctic",
  Oceania: "Oceanic",
  Oceanic: "Oceanic",
};

export function normalizeRealm(realm: string): BiogeographicRealm {
  const mapped = REALM_ALIASES[realm];
  if (!mapped) {
    throw new Error(`Unknown biogeographic realm: ${realm}`);
  }
  return mapped;
}

export function isCatalogRealm(realm: string): realm is BiogeographicRealm {
  return (WWF_REALMS as readonly string[]).includes(realm);
}
