import { WWF_REALMS } from "./types";

export const SPOILER_PLACE_TOKENS = [
  ...WWF_REALMS,
  "Africa",
  "African",
  "Antarctica",
  "Antarctic",
  "Arctic",
  "Asia",
  "Asian",
  "Australia",
  "Australian",
  "Europe",
  "European",
  "America",
  "Americas",
  "American",
  "North America",
  "South America",
  "Central America",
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
  "Amazonia",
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
  "Indian",
  "China",
  "Japan",
  "Mexico",
  "Patagonia",
  "Borneo",
  "Sumatra",
  "Tasmania",
  "Iceland",
  "Greenland",
  "Sulawesi",
  "New Guinea",
  "Pacific",
  "Atlantic",
  "Southern Ocean",
  "Indian Ocean",
  "Caribbean",
  "Mediterranean",
  "Cerrado",
  "Gobi",
  "Kalahari",
  "Namib",
  "Karoo",
  "Alps",
  "Sundaland",
  "Indo-Pacific",
  "Venezuela",
  "Argentina",
  "Bolivia",
  "Colombia",
  "Italy",
  "Slovenia",
  "Croatia",
  "Hawaii",
  "Hawaiian",
  "Lord Howe",
  "Chinese",
  "Tasmanian",
  "Philippine",
  "Ethiopian",
  "Ethiopia",
  "Ituri",
  "Sierra",
  "Sierra Nevada",
  "Komodo",
  "Flores",
  "Xochimilco",
  "Orinoco",
  "Taklamakan",
  "Sahel",
  "Sonoran",
  "Mojave",
  "Dinaric",
  "Virunga",
  "Bwindi",
  "Aldabra",
  "Socotra",
  "New Caledonia",
  "Caledonian",
  "Great Plains",
  "Mesoamerican",
  "Mesoamerica",
  "Wallacean",
  "Wallacea",
  "Scotia",
  "Iberian",
  "Congo",
] as const;

const SORTED_TOKENS = [...SPOILER_PLACE_TOKENS].sort((a, b) => b.length - a.length);

function tokenPattern(token: string): RegExp {
  return new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
}

export function findSpoilerTokens(text: string): string[] {
  const hits: string[] = [];
  for (const token of SORTED_TOKENS) {
    if (tokenPattern(token).test(text)) hits.push(token);
  }
  return hits;
}

export function sanitizeSpoilerText(value: string): string {
  let next = value;
  for (const token of SORTED_TOKENS) {
    next = next.replace(tokenPattern(token), "");
  }
  return next
    .replace(/\(\s*\)/g, "")
    .replace(/'s\b/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+,/g, ",")
    .replace(/\s+·\s+·/g, " · ")
    .replace(/\b(of|in|on|across)\s*$/gi, "")
    .replace(/^[,\s·]+|[,\s·]+$/g, "")
    .replace(/\s+'/g, "'")
    .trim();
}
