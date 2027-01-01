import { SPECIES_CATALOG } from "@/data/species";
import { SPECIMEN_MODELS } from "@/data/specimenModels";
import { hashString, mulberry32, puzzleNumberForDate } from "./daily";
import { publishedTransectIds } from "./publishedSchedule";
import { LIVE_SCHEDULE_START, selectScheduledTransectIds } from "./speciesSchedule";
import { shareSquareForPercent } from "@/lib/shareText";

/** Earth's playable vertical slice: Challenger-deep waters up to high peaks. */
export const TRANSECT_MIN_METERS = -4000;
export const TRANSECT_MAX_METERS = 6000;
export const TRANSECT_ROUND_MAX = 100;
export const TRANSECT_RUN_MAX = 500;
export const TRANSECT_ROUNDS = 5;
/** Exponential decay constant, in meters, once a guess leaves the real band. */
export const TRANSECT_DECAY_METERS = 850;
export const TRANSECT_STORAGE_KEY = "biotap:v1:transect";

export type TransectBucket = "marine" | "lowland" | "mountain";
export type TransectMode = "daily" | "practice";

export type VerticalZoneId =
  | "deep-ocean"
  | "sunlit-sea"
  | "coast-wetlands"
  | "forest-savanna"
  | "mountain-slopes"
  | "high-alpine";

export type VerticalZone = {
  id: VerticalZoneId;
  name: string;
  shortName: string;
  minMeters: number;
  maxMeters: number;
  from: string;
  to: string;
};

export type TransectSpecies = {
  speciesId: string;
  minMeters: number;
  maxMeters: number;
  sweetSpotMeters: number;
  bucket: TransectBucket;
  habitatClue: string;
  whyHere: string;
  sourceNote: string;
};

export type TransectRound = {
  index: number;
  speciesId: string;
};

export type TransectPuzzle = {
  date: string;
  puzzleNumber: number;
  mode: TransectMode;
  rounds: TransectRound[];
};

export type TransectGuess = {
  speciesId: string;
  meters: number;
  score: number;
  insideBand: boolean;
  distanceMeters: number;
};

export type TransectRun = {
  date: string;
  mode: TransectMode;
  puzzleNumber: number;
  speciesIds: string[];
  guesses: TransectGuess[];
  totalScore: number;
  completedAt: string;
};

export const VERTICAL_ZONES: VerticalZone[] = [
  {
    id: "deep-ocean",
    name: "Deep Ocean",
    shortName: "Deep Ocean",
    minMeters: -4000,
    maxMeters: -200,
    from: "#03101f",
    to: "#0a2d5c",
  },
  {
    id: "sunlit-sea",
    name: "Sunlit Sea & Reef",
    shortName: "Sunlit Sea",
    minMeters: -200,
    maxMeters: 0,
    from: "#0b6f86",
    to: "#2ec4b6",
  },
  {
    id: "coast-wetlands",
    name: "Coast & Wetlands",
    shortName: "Coast",
    minMeters: 0,
    maxMeters: 600,
    from: "#3d8f62",
    to: "#c4b15a",
  },
  {
    id: "forest-savanna",
    name: "Forest & Savanna",
    shortName: "Forest",
    minMeters: 600,
    maxMeters: 1800,
    from: "#1f6a38",
    to: "#4f9a3c",
  },
  {
    id: "mountain-slopes",
    name: "Mountain Slopes",
    shortName: "Slopes",
    minMeters: 1800,
    maxMeters: 3500,
    from: "#5d6d62",
    to: "#8b9388",
  },
  {
    id: "high-alpine",
    name: "High Alpine Peaks",
    shortName: "High Alpine",
    minMeters: 3500,
    maxMeters: 6000,
    from: "#9aa6b0",
    to: "#e8eef3",
  },
];

/**
 * Typical vertical bands, derived from catalog field notes and well-established
 * species biology. Depths are negative meters; land elevations are positive.
 * Each `sourceNote` quotes the catalog elevation line used as the check.
 */
export const TRANSECT_SPECIES: TransectSpecies[] = [
  {
    speciesId: "coelacanth",
    minMeters: -700,
    maxMeters: -150,
    sweetSpotMeters: -280,
    bucket: "marine",
    habitatClue: "Dark rocky slopes and lava caves",
    whyHere: "It rests in cool, dim caves on deep rocky slopes, far below the sunlit reef.",
    sourceNote: "About 150 to 700 m depth",
  },
  {
    speciesId: "narwhal",
    minMeters: -1500,
    maxMeters: 0,
    sweetSpotMeters: -700,
    bucket: "marine",
    habitatClue: "Arctic pack ice and polar fjords",
    whyHere: "Winter feeding means long dives under pack ice, often hundreds of meters down.",
    sourceNote: "Surface to dives of 1,000 m or more under pack ice",
  },
  {
    speciesId: "leatherback-sea-turtle",
    minMeters: -1000,
    maxMeters: 0,
    sweetSpotMeters: -40,
    bucket: "marine",
    habitatClue: "Open ocean, jellyfish on the move",
    whyHere: "It hunts jellyfish from the surface down through deep dives of a kilometer or more.",
    sourceNote: "Surface to dives over 1,000 m",
  },
  {
    speciesId: "whale-shark",
    minMeters: -1000,
    maxMeters: 0,
    sweetSpotMeters: -20,
    bucket: "marine",
    habitatClue: "Warm seas where plankton gathers",
    whyHere: "This filter-feeder cruises warm surface water and still plunges on deep dives.",
    sourceNote: "Surface to deep dives over 1,000 m",
  },
  {
    speciesId: "ocean-sunfish",
    minMeters: -500,
    maxMeters: 0,
    sweetSpotMeters: -40,
    bucket: "marine",
    habitatClue: "Open ocean, sometimes basking sideways",
    whyHere: "It basks at the surface, then drops several hundred meters after jellyfish.",
    sourceNote: "Surface to deep dives of several hundred meters",
  },
  {
    speciesId: "blue-whale",
    minMeters: -300,
    maxMeters: 0,
    sweetSpotMeters: -80,
    bucket: "marine",
    habitatClue: "Cold, food-rich open ocean",
    whyHere: "Krill blooms keep blue whales feeding from the surface through deep lunges.",
    sourceNote: "Surface to deep feeding dives",
  },
  {
    speciesId: "weddell-seal",
    minMeters: -400,
    maxMeters: 5,
    sweetSpotMeters: -150,
    bucket: "marine",
    habitatClue: "Antarctic fast ice and breathing holes",
    whyHere: "It lives on coastal ice and commonly dives a few hundred meters beneath it.",
    sourceNote: "Sea ice surface; dives commonly 100–400 m",
  },
  {
    speciesId: "leopard-seal",
    minMeters: -300,
    maxMeters: 5,
    sweetSpotMeters: -40,
    bucket: "marine",
    habitatClue: "Pack-ice edges in cold southern seas",
    whyHere: "It patrols ice edges and usually hunts within a few hundred meters of the surface.",
    sourceNote: "Sea ice and surface waters; dives usually under 300 m",
  },
  {
    speciesId: "beluga",
    minMeters: -400,
    maxMeters: 0,
    sweetSpotMeters: -40,
    bucket: "marine",
    habitatClue: "Polar coasts, estuaries, and ice edges",
    whyHere: "Belugas follow ice edges and dive hundreds of meters in cold coastal seas.",
    sourceNote: "Surface to dives of hundreds of meters",
  },
  {
    speciesId: "hawaiian-monk-seal",
    minMeters: -150,
    maxMeters: 5,
    sweetSpotMeters: -60,
    bucket: "marine",
    habitatClue: "Remote tropical atolls and reefs",
    whyHere: "It hauls out on quiet beaches and commonly forages tens of meters down on the reef.",
    sourceNote: "Sea level; dives commonly to 50–100 m, sometimes deeper",
  },
  {
    speciesId: "walrus",
    minMeters: -80,
    maxMeters: 5,
    sweetSpotMeters: -25,
    bucket: "marine",
    habitatClue: "Shallow polar shelves and sea ice",
    whyHere: "Walruses grub clams from shallow shelf seabeds, then rest on ice or beaches.",
    sourceNote: "Surface to shallow seabed feeding dives",
  },
  {
    speciesId: "vaquita",
    minMeters: -50,
    maxMeters: 0,
    sweetSpotMeters: -20,
    bucket: "marine",
    habitatClue: "Shallow, murky gulf water",
    whyHere: "This tiny porpoise stays in shallow coastal water, mostly less than 50 meters deep.",
    sourceNote: "Shallow water, mostly under 50 m",
  },
  {
    speciesId: "galapagos-penguin",
    minMeters: -50,
    maxMeters: 10,
    sweetSpotMeters: 0,
    bucket: "marine",
    habitatClue: "Western island coasts cooled by upwelling",
    whyHere: "It nests at the shore and usually forages in the top 50 meters of cold upwelling.",
    sourceNote: "Sea level; foraging dives usually under 50 m",
  },
  {
    speciesId: "dugong",
    minMeters: -10,
    maxMeters: 0,
    sweetSpotMeters: -4,
    bucket: "marine",
    habitatClue: "Warm seagrass meadows near shore",
    whyHere: "Dugongs graze seagrass in shallow coastal water, mostly less than 10 meters deep.",
    sourceNote: "Shallow coastal waters, mostly under 10 m",
  },
  {
    speciesId: "marine-iguana",
    minMeters: -12,
    maxMeters: 5,
    sweetSpotMeters: 0,
    bucket: "marine",
    habitatClue: "Black lava shores and nearby shallows",
    whyHere: "It basks on lava at the waterline and grazes algae in the shallow intertidal.",
    sourceNote: "Sea level",
  },
  {
    speciesId: "emperor-penguin",
    minMeters: -200,
    maxMeters: 20,
    sweetSpotMeters: 0,
    bucket: "marine",
    habitatClue: "Stable sea ice and nearby polar water",
    whyHere: "Colonies stand on fast ice at the sea surface, then dive for fish in nearby water.",
    sourceNote: "Sea level to coastal ice shelves",
  },
  {
    speciesId: "southern-right-whale",
    minMeters: -50,
    maxMeters: 0,
    sweetSpotMeters: -8,
    bucket: "marine",
    habitatClue: "Sheltered bays and cool southern seas",
    whyHere: "It feeds in cool seas and calves in shallow, sheltered coastal water.",
    sourceNote: "Surface to shallow coastal calving waters",
  },
  {
    speciesId: "polar-bear",
    minMeters: 0,
    maxMeters: 40,
    sweetSpotMeters: 0,
    bucket: "lowland",
    habitatClue: "Sea ice, polar coasts, and open leads",
    whyHere: "Polar bears hunt seals from sea ice that sits right at the ocean surface.",
    sourceNote: "Sea level",
  },
  {
    speciesId: "atlantic-puffin",
    minMeters: 5,
    maxMeters: 300,
    sweetSpotMeters: 40,
    bucket: "lowland",
    habitatClue: "North Atlantic cliffs and grassy islands",
    whyHere: "Puffins nest in cliff-top and island burrows a few meters to a few hundred meters up.",
    sourceNote: "Sea cliffs from a few meters to a few hundred meters",
  },
  {
    speciesId: "humboldt-penguin",
    minMeters: 0,
    maxMeters: 80,
    sweetSpotMeters: 8,
    bucket: "lowland",
    habitatClue: "Arid rocky coasts of the cold current",
    whyHere: "Colonies sit on coastal cliffs and guano shores just above the cold Pacific.",
    sourceNote: "Sea level to coastal cliffs",
  },
  {
    speciesId: "capybara",
    minMeters: 0,
    maxMeters: 500,
    sweetSpotMeters: 80,
    bucket: "lowland",
    habitatClue: "Riverbanks, marshes, and flooded grass",
    whyHere: "Capybaras stay beside lowland rivers and marshes where grass and water meet.",
    sourceNote: "Mostly lowlands",
  },
  {
    speciesId: "giant-river-otter",
    minMeters: 0,
    maxMeters: 500,
    sweetSpotMeters: 90,
    bucket: "lowland",
    habitatClue: "Slow rainforest rivers and oxbow lakes",
    whyHere: "Family groups hunt fish along lowland rainforest rivers, mostly below 500 meters.",
    sourceNote: "Lowland rivers, mostly below 500 m",
  },
  {
    speciesId: "proboscis-monkey",
    minMeters: 0,
    maxMeters: 350,
    sweetSpotMeters: 15,
    bucket: "lowland",
    habitatClue: "Mangrove and river forest at the coast",
    whyHere: "These monkeys live in coastal mangrove and river forest, mostly below 350 meters.",
    sourceNote: "Coastal lowlands, mostly below 350 m",
  },
  {
    speciesId: "hoatzin",
    minMeters: 0,
    maxMeters: 500,
    sweetSpotMeters: 70,
    bucket: "lowland",
    habitatClue: "Flooded forest along tropical rivers",
    whyHere: "Hoatzins stay in lowland floodplain forest, mostly below 500 meters.",
    sourceNote: "Lowland floodplains, mostly below 500 m",
  },
  {
    speciesId: "harpy-eagle",
    minMeters: 0,
    maxMeters: 900,
    sweetSpotMeters: 180,
    bucket: "lowland",
    habitatClue: "Tall lowland rainforest canopy",
    whyHere: "Harpy eagles hunt the unbroken canopy of lowland rainforest, mostly below 900 meters.",
    sourceNote: "Mostly below 900 m",
  },
  {
    speciesId: "bornean-orangutan",
    minMeters: 0,
    maxMeters: 1000,
    sweetSpotMeters: 180,
    bucket: "lowland",
    habitatClue: "Lowland dipterocarp and peat-swamp forest",
    whyHere: "Bornean orangutans keep to lowland and peat-swamp forest, mostly below 1,000 meters.",
    sourceNote: "Mostly below 1,000 m",
  },
  {
    speciesId: "okapi",
    minMeters: 500,
    maxMeters: 1500,
    sweetSpotMeters: 900,
    bucket: "lowland",
    habitatClue: "Closed-canopy Congo rainforest",
    whyHere: "Okapi browse shaded Ituri forest trails in a mid-elevation rainforest belt.",
    sourceNote: "About 500–1,500 m",
  },
  {
    speciesId: "shoebill",
    minMeters: 600,
    maxMeters: 1500,
    sweetSpotMeters: 1000,
    bucket: "lowland",
    habitatClue: "Papyrus swamp and flooded grassland",
    whyHere: "Shoebills hunt lungfish in basin wetlands that sit well above the coastal plain.",
    sourceNote: "Mostly 600–1,500 m basin wetlands",
  },
  {
    speciesId: "jaguar",
    minMeters: 0,
    maxMeters: 2000,
    sweetSpotMeters: 250,
    bucket: "lowland",
    habitatClue: "Wet forest, swamp, and river corridors",
    whyHere: "Jaguars keep to wet forest and river cover, mostly in the lowlands up to about 2,000 meters.",
    sourceNote: "Mostly lowlands to about 2,000 m",
  },
  {
    speciesId: "kea",
    minMeters: 600,
    maxMeters: 2000,
    sweetSpotMeters: 1400,
    bucket: "mountain",
    habitatClue: "Southern Alps beech forest and basins",
    whyHere: "Kea are alpine parrots of New Zealand mountain forest, scrub, and high basins.",
    sourceNote: "About 600–2,000 m",
  },
  {
    speciesId: "giant-sequoia",
    minMeters: 1400,
    maxMeters: 2150,
    sweetSpotMeters: 1800,
    bucket: "mountain",
    habitatClue: "Moist Sierra mixed-conifer groves",
    whyHere: "Native groves sit in a narrow Sierra belt fed by snowmelt and opened by fire.",
    sourceNote: "About 1,400–2,150 m",
  },
  {
    speciesId: "andean-cock-of-the-rock",
    minMeters: 500,
    maxMeters: 2400,
    sweetSpotMeters: 1600,
    bucket: "mountain",
    habitatClue: "Misty Andean cloud-forest ravines",
    whyHere: "Leks form in humid montane ravines on the eastern Andean slope.",
    sourceNote: "About 500–2,400 m",
  },
  {
    speciesId: "resplendent-quetzal",
    minMeters: 1200,
    maxMeters: 3000,
    sweetSpotMeters: 1800,
    bucket: "mountain",
    habitatClue: "Cool cloud forest with wild avocados",
    whyHere: "Quetzals track fruiting laurels inside a narrow montane cloud-forest belt.",
    sourceNote: "About 1,200–3,000 m",
  },
  {
    speciesId: "giant-panda",
    minMeters: 1200,
    maxMeters: 3400,
    sweetSpotMeters: 2200,
    bucket: "mountain",
    habitatClue: "Cool bamboo forest in central China",
    whyHere: "Giant pandas persist in montane bamboo forest between roughly 1,200 and 3,400 meters.",
    sourceNote: "About 1,200–3,400 m",
  },
  {
    speciesId: "spectacled-bear",
    minMeters: 1000,
    maxMeters: 4000,
    sweetSpotMeters: 2200,
    bucket: "mountain",
    habitatClue: "Andean cloud forest and páramo edge",
    whyHere: "The only South American bear climbs cloud forest and high grassland for fruit and bromeliads.",
    sourceNote: "About 1,000–4,000 m",
  },
  {
    speciesId: "axolotl",
    minMeters: 2200,
    maxMeters: 2300,
    sweetSpotMeters: 2240,
    bucket: "mountain",
    habitatClue: "High canals of a remnant lake",
    whyHere: "Wild axolotls survive only in high-altitude canals around 2,200 meters.",
    sourceNote: "About 2,200 m",
  },
  {
    speciesId: "markhor",
    minMeters: 600,
    maxMeters: 3600,
    sweetSpotMeters: 2200,
    bucket: "mountain",
    habitatClue: "Steep dry cliffs and open mountain woodland",
    whyHere: "Markhor climb dry mountain slopes and cliffs where few predators can follow.",
    sourceNote: "About 600 to 3,600 m",
  },
  {
    speciesId: "alpine-ibex",
    minMeters: 1600,
    maxMeters: 3200,
    sweetSpotMeters: 2500,
    bucket: "mountain",
    habitatClue: "High Alps rock above the treeline",
    whyHere: "Ibex spend summer on steep rock above treeline and drop lower when snow covers forage.",
    sourceNote: "About 1,600–3,200 m",
  },
  {
    speciesId: "mountain-gorilla",
    minMeters: 2200,
    maxMeters: 4300,
    sweetSpotMeters: 3000,
    bucket: "mountain",
    habitatClue: "Misty Albertine Rift montane forest",
    whyHere: "Mountain gorillas survive only in two highland forest blocks of cool montane woods.",
    sourceNote: "About 2,200–4,300 m",
  },
  {
    speciesId: "red-panda",
    minMeters: 2200,
    maxMeters: 4800,
    sweetSpotMeters: 3200,
    bucket: "mountain",
    habitatClue: "Eastern Himalayan forest with bamboo",
    whyHere: "Red pandas need cool temperate forest and bamboo understory on high Himalayan slopes.",
    sourceNote: "About 2,200–4,800 m",
  },
  {
    speciesId: "himalayan-monal",
    minMeters: 2100,
    maxMeters: 4500,
    sweetSpotMeters: 3200,
    bucket: "mountain",
    habitatClue: "Oak-rhododendron slopes and high meadows",
    whyHere: "This pheasant follows the seasonal line between mountain forest and alpine meadow.",
    sourceNote: "About 2,100–4,500 m",
  },
  {
    speciesId: "gelada",
    minMeters: 1800,
    maxMeters: 4400,
    sweetSpotMeters: 3200,
    bucket: "mountain",
    habitatClue: "Ethiopian highland grass and cliff ledges",
    whyHere: "Geladas graze cool Afroalpine grassland and sleep on cliff ledges at night.",
    sourceNote: "About 1,800–4,400 m",
  },
  {
    speciesId: "andean-flamingo",
    minMeters: 2300,
    maxMeters: 4500,
    sweetSpotMeters: 3800,
    bucket: "mountain",
    habitatClue: "High salt lakes on the dry plateau",
    whyHere: "Andean flamingos filter diatoms from cold salt lakes high on the Altiplano.",
    sourceNote: "About 2,300–4,500 m salt lakes",
  },
  {
    speciesId: "vicuna",
    minMeters: 3200,
    maxMeters: 4800,
    sweetSpotMeters: 4000,
    bucket: "mountain",
    habitatClue: "Windy high Andean puna grassland",
    whyHere: "Vicunas graze thin-air puna grasses, helped by fine fleece and efficient lungs.",
    sourceNote: "About 3,200–4,800 m",
  },
  {
    speciesId: "puya-raimondii",
    minMeters: 3200,
    maxMeters: 4800,
    sweetSpotMeters: 4000,
    bucket: "mountain",
    habitatClue: "Isolated high-Andean grassland slopes",
    whyHere: "Queen of the Andes grows on cold, sun-struck puna slopes for decades before it blooms.",
    sourceNote: "About 3,200–4,800 m",
  },
  {
    speciesId: "snow-leopard",
    minMeters: 3000,
    maxMeters: 5500,
    sweetSpotMeters: 4200,
    bucket: "mountain",
    habitatClue: "Broken alpine ridges and cold ravines",
    whyHere: "Snow leopards hunt ibex and blue sheep on Central Asian ranges above the treeline.",
    sourceNote: "Mostly 3,000–5,500 m",
  },
  {
    speciesId: "andean-condor",
    minMeters: 0,
    maxMeters: 5500,
    sweetSpotMeters: 3500,
    bucket: "mountain",
    habitatClue: "Andean cliffs, open slopes, and sea cliffs",
    whyHere: "Condors ride rising air from Pacific sea cliffs all the way into the high Andes.",
    sourceNote: "Sea cliffs to above 5,000 m",
  },
  {
    speciesId: "argali",
    minMeters: 1000,
    maxMeters: 5500,
    sweetSpotMeters: 3500,
    bucket: "mountain",
    habitatClue: "Open mountain steppe and alpine meadow",
    whyHere: "Argali graze high Central Asian plateaus, from foothill steppe up into alpine grass.",
    sourceNote: "About 1,000 to 5,500 m",
  },
];

export const TRANSECT_SPECIES_BY_ID: Record<string, TransectSpecies> = Object.fromEntries(
  TRANSECT_SPECIES.map((entry) => [entry.speciesId, entry]),
);

export function getTransectSpecies(speciesId: string): TransectSpecies {
  const entry = TRANSECT_SPECIES_BY_ID[speciesId];
  if (!entry) throw new Error(`Unknown transect species: ${speciesId}`);
  return entry;
}

export function clampTransectMeters(meters: number): number {
  if (!Number.isFinite(meters)) return 0;
  return Math.min(TRANSECT_MAX_METERS, Math.max(TRANSECT_MIN_METERS, Math.round(meters)));
}

export function zoneForMeters(meters: number): VerticalZone {
  const value = clampTransectMeters(meters);
  for (const zone of VERTICAL_ZONES) {
    if (value < zone.maxMeters || zone.id === "high-alpine") {
      if (value >= zone.minMeters) return zone;
    }
  }
  return VERTICAL_ZONES[VERTICAL_ZONES.length - 1]!;
}

export function formatMeters(meters: number): string {
  const value = clampTransectMeters(meters);
  const abs = Math.abs(value).toLocaleString("en-US");
  if (value > 0) return `+${abs} m`;
  if (value < 0) return `-${abs} m`;
  return "0 m";
}

export function formatTransectReadout(meters: number): string {
  const zone = zoneForMeters(meters);
  return `${formatMeters(meters)} · ${zone.shortName}`;
}

/** Mid-band snap used when a player taps a named vertical zone. */
export function snapMetersForZone(zone: VerticalZone): number {
  return clampTransectMeters(Math.round((zone.minMeters + zone.maxMeters) / 2));
}

export function formatTransectDelta(distanceMeters: number, insideBand: boolean): string {
  if (insideBand || distanceMeters <= 0) return "Spot on!";
  return `${Math.round(distanceMeters).toLocaleString("en-US")} m off`;
}

export function transectScoreTone(score: number): "perfect" | "strong" | "fair" | "miss" {
  if (score >= 95) return "perfect";
  if (score >= 70) return "strong";
  if (score >= 35) return "fair";
  return "miss";
}

/**
 * Piecewise column scale so the sunlit sea, coast, and forest get enough
 * travel for a thumb, while the full −4,000 m to +6,000 m slice still fits.
 */
const COLUMN_STOPS = [
  { meters: -4000, unit: 0 },
  { meters: -1000, unit: 0.16 },
  { meters: -200, unit: 0.3 },
  { meters: 0, unit: 0.42 },
  { meters: 200, unit: 0.5 },
  { meters: 800, unit: 0.6 },
  { meters: 1800, unit: 0.7 },
  { meters: 3500, unit: 0.82 },
  { meters: 6000, unit: 1 },
] as const;

function interpolate(
  value: number,
  fromKey: "meters" | "unit",
  toKey: "meters" | "unit",
): number {
  const first = COLUMN_STOPS[0]!;
  const last = COLUMN_STOPS[COLUMN_STOPS.length - 1]!;
  if (value <= first[fromKey]) return first[toKey];
  if (value >= last[fromKey]) return last[toKey];
  for (let i = 1; i < COLUMN_STOPS.length; i++) {
    const prev = COLUMN_STOPS[i - 1]!;
    const next = COLUMN_STOPS[i]!;
    if (value <= next[fromKey]) {
      const span = next[fromKey] - prev[fromKey];
      const t = span === 0 ? 0 : (value - prev[fromKey]) / span;
      return prev[toKey] + t * (next[toKey] - prev[toKey]);
    }
  }
  return last[toKey];
}

export function metersToUnit(meters: number): number {
  return interpolate(clampTransectMeters(meters), "meters", "unit");
}

export function unitToMeters(unit: number): number {
  const clamped = Math.min(1, Math.max(0, unit));
  return clampTransectMeters(interpolate(clamped, "unit", "meters"));
}

export function distanceOutsideBand(meters: number, entry: TransectSpecies): number {
  const value = clampTransectMeters(meters);
  if (value < entry.minMeters) return entry.minMeters - value;
  if (value > entry.maxMeters) return value - entry.maxMeters;
  return 0;
}

export function scoreTransectGuess(meters: number, entry: TransectSpecies): number {
  const distance = distanceOutsideBand(meters, entry);
  if (distance <= 0) return TRANSECT_ROUND_MAX;
  return Math.max(0, Math.round(TRANSECT_ROUND_MAX * Math.exp(-distance / TRANSECT_DECAY_METERS)));
}

export function scoreTransectRound(meters: number, speciesId: string): TransectGuess {
  const entry = getTransectSpecies(speciesId);
  const clamped = clampTransectMeters(meters);
  const distanceMeters = distanceOutsideBand(clamped, entry);
  return {
    speciesId,
    meters: clamped,
    score: scoreTransectGuess(clamped, entry),
    insideBand: distanceMeters === 0,
    distanceMeters,
  };
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

function takeUnique(pool: TransectSpecies[], count: number, rng: () => number, used: Set<string>): TransectSpecies[] {
  const available = shuffle(
    pool.filter((entry) => !used.has(entry.speciesId)),
    rng,
  );
  const chosen = available.slice(0, count);
  for (const entry of chosen) used.add(entry.speciesId);
  return chosen;
}

export function transectHas3dModel(speciesId: string): boolean {
  return Boolean(SPECIMEN_MODELS[speciesId]);
}

/** Daily Vertical Transect draws only from species with a shipped interactive 3D model. */
export function dailyTransectSpeciesPool(): TransectSpecies[] {
  return TRANSECT_SPECIES.filter((entry) => transectHas3dModel(entry.speciesId));
}

export function transectPoolByBucket(
  bucket: TransectBucket,
  pool: TransectSpecies[] = TRANSECT_SPECIES,
): TransectSpecies[] {
  return pool.filter((entry) => entry.bucket === bucket);
}

function sweetSpotZones(entries: TransectSpecies[]): Set<VerticalZoneId> {
  return new Set(entries.map((entry) => zoneForMeters(entry.sweetSpotMeters).id));
}

/** Daily rounds should span sea to mountain life across at least four named bands. */
export function dailyTransectHasSpread(entries: TransectSpecies[]): boolean {
  if (entries.length !== TRANSECT_ROUNDS) return false;
  const sweets = entries.map((entry) => entry.sweetSpotMeters);
  return sweetSpotZones(entries).size >= 4 && Math.min(...sweets) < 0 && Math.max(...sweets) >= 1800;
}

function pickDailyTransectEntries(date: string, attempt: number): TransectSpecies[] {
  const seed = attempt === 0 ? `biotap-transect:${date}` : `biotap-transect:${date}:spread${attempt}`;
  const rng = mulberry32(hashString(seed));
  const pool = dailyTransectSpeciesPool();
  const used = new Set<string>();
  const marine = takeUnique(transectPoolByBucket("marine", pool), 2, rng, used);
  const lowland = takeUnique(transectPoolByBucket("lowland", pool), 1, rng, used);
  const mountain = takeUnique(transectPoolByBucket("mountain", pool), 2, rng, used);
  return shuffle([...marine, ...lowland, ...mountain], rng);
}

function puzzleFromEntries(date: string, mode: TransectMode, entries: TransectSpecies[]): TransectPuzzle {
  return {
    date,
    puzzleNumber: mode === "daily" ? puzzleNumberForDate(date) : 0,
    mode,
    rounds: entries.map((entry, index) => ({
      index,
      speciesId: entry.speciesId,
    })),
  };
}

export function selectDailyTransect(date: string): TransectPuzzle {
  const published = publishedTransectIds(date);
  if (published) {
    return puzzleFromEntries(
      date,
      "daily",
      published.map((speciesId) => getTransectSpecies(speciesId)),
    );
  }
  if (date >= LIVE_SCHEDULE_START) {
    return puzzleFromEntries(
      date,
      "daily",
      selectScheduledTransectIds(SPECIES_CATALOG, date).map((speciesId) => getTransectSpecies(speciesId)),
    );
  }
  let best: TransectSpecies[] | null = null;
  let bestZones = 0;
  for (let attempt = 0; attempt < 48; attempt++) {
    const chosen = pickDailyTransectEntries(date, attempt);
    if (chosen.length !== TRANSECT_ROUNDS) {
      throw new Error(`Daily transect for ${date} did not fill 5 rounds`);
    }
    if (dailyTransectHasSpread(chosen)) {
      return puzzleFromEntries(date, "daily", chosen);
    }
    const zones = sweetSpotZones(chosen).size;
    if (!best || zones > bestZones) {
      best = chosen;
      bestZones = zones;
    }
  }
  if (best && best.length === TRANSECT_ROUNDS) {
    return puzzleFromEntries(date, "daily", best);
  }
  throw new Error(`Daily transect for ${date} did not fill 5 rounds`);
}

export function selectPracticeTransect(seed = "practice"): TransectPuzzle {
  const rng = mulberry32(hashString(`biotap-transect-practice:${seed}`));
  const used = new Set<string>();
  const marine = takeUnique(transectPoolByBucket("marine"), 1, rng, used);
  const lowland = takeUnique(transectPoolByBucket("lowland"), 1, rng, used);
  const mountain = takeUnique(transectPoolByBucket("mountain"), 1, rng, used);
  const rest = takeUnique(TRANSECT_SPECIES, 2, rng, used);
  const rounds = shuffle([...marine, ...lowland, ...mountain, ...rest], rng).map((entry, index) => ({
    index,
    speciesId: entry.speciesId,
  }));
  return {
    date: seed,
    puzzleNumber: 0,
    mode: "practice",
    rounds,
  };
}

export function formatTransectShareText(
  run: Pick<TransectRun, "mode" | "puzzleNumber" | "totalScore" | "guesses">,
  origin?: string,
): string {
  const header =
    run.mode === "practice"
      ? `Wallacea Transect Practice · ${run.totalScore}/${TRANSECT_RUN_MAX}`
      : `Wallacea Transect #${run.puzzleNumber} · ${run.totalScore}/${TRANSECT_RUN_MAX}`;
  const grid = run.guesses.map((guess) => shareSquareForPercent(guess.score)).join("");
  const base = (origin ?? "").replace(/\/$/, "") || "https://biotap-zeta.vercel.app";
  return [header, grid, `${base}/transect`].join("\n");
}

export function emptyTransectRun(puzzle: TransectPuzzle): TransectRun {
  return {
    date: puzzle.date,
    mode: puzzle.mode,
    puzzleNumber: puzzle.puzzleNumber,
    speciesIds: puzzle.rounds.map((round) => round.speciesId),
    guesses: [],
    totalScore: 0,
    completedAt: "",
  };
}
