import { WWF_REALMS, type Species } from "./types";

export const HABITAT_HINT_PENALTY = 10;
export const EARTH_FORCE_HINT_PENALTY = 15;
export const MAX_DEDUCTION_HINTS = 2;

const PLACE_TOKENS = [
  ...WWF_REALMS,
  "Africa",
  "Antarctica",
  "Arctic",
  "Asia",
  "Australia",
  "Australian",
  "Europe",
  "America",
  "Americas",
  "New Zealand",
  "South Island",
  "North Island",
  "Madagascar",
  "Galápagos",
  "Galapagos",
  "Andes",
  "Andean",
  "Himalaya",
  "Himalayan",
  "Amazon",
  "Sahara",
  "Siberia",
  "Canada",
  "Alaska",
  "California",
  "Nepal",
  "Ecuador",
  "Panama",
  "Finland",
  "France",
  "Slovakia",
  "Philippines",
  "Indonesia",
  "Brazil",
  "Chile",
  "Peru",
  "India",
  "China",
  "Japan",
  "Mexico",
  "Patagonia",
  "Borneo",
  "Sumatra",
  "Tasmania",
  "Iceland",
  "Greenland",
];

export function deductionHintPenalty(hintsUsed: number): number {
  if (hintsUsed >= 2) return HABITAT_HINT_PENALTY + EARTH_FORCE_HINT_PENALTY;
  if (hintsUsed >= 1) return HABITAT_HINT_PENALTY;
  return 0;
}

export function sanitizeHintText(value: string): string {
  let next = value;
  for (const token of PLACE_TOKENS) {
    const pattern = new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
    next = next.replace(pattern, "");
  }
  return next
    .replace(/'s\b/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+,/g, ",")
    .replace(/\b(of|in|on|across)\s*$/gi, "")
    .replace(/^[,\s]+|[,\s]+$/g, "")
    .replace(/\s+'/g, "'")
    .trim();
}

export function habitatElevationHint(species: Species): string {
  const habitat = sanitizeHintText(species.fieldNote.habitat) || sanitizeHintText(species.fieldNote.biome) || "Specialized native habitat";
  const elevation = sanitizeHintText(species.fieldNote.elevation) || "Elevation band varies with the habitat";
  return `${habitat} · ${elevation}`;
}
