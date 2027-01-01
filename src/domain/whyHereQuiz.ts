import wave350WhyHere from "../data/wave350-why-here.json";
import wave750WhyHere from "../data/wave750-why-here.json";
import { hashString, mulberry32 } from "./daily";
import type { GameMode, RoundGuess, Species } from "./types";

export const WHY_HERE_DRIVER_IDS = [
  "high-altitude-cliffs",
  "stable-polar-sea-ice",
  "ancient-island-isolation",
  "dense-rainforest-canopy",
  "desert-rain-shadow",
  "cold-ocean-upwelling",
  "savanna-open-grassland",
  "wetlands-river-basins",
  "temperate-woodland",
  "coral-reefs-kelp",
  "biogeographic-crossroads",
  "seasonal-flyways",
] as const;

export type WhyHereDriverId = (typeof WHY_HERE_DRIVER_IDS)[number];

export type WhyHereDriver = {
  id: WhyHereDriverId;
  title: string;
  cue: string;
};

export type WhyHereOutcome = "correct" | "wrong" | "skipped";

export type WhyHereOption = WhyHereDriver & {
  correct: boolean;
};

export type WhyHereRound = {
  speciesId: string;
  seed: string;
  question: string;
  correctId: WhyHereDriverId;
  options: WhyHereOption[];
};

export const WHY_HERE_DRIVERS: Record<WhyHereDriverId, WhyHereDriver> = {
  "high-altitude-cliffs": {
    id: "high-altitude-cliffs",
    title: "High-Altitude Cliffs",
    cue: "Cold thin air, steep rock, and mountain wind.",
  },
  "stable-polar-sea-ice": {
    id: "stable-polar-sea-ice",
    title: "Stable Polar Sea Ice",
    cue: "Ice, tundra, and a long polar winter.",
  },
  "ancient-island-isolation": {
    id: "ancient-island-isolation",
    title: "Ancient Island Isolation",
    cue: "Life evolved alone after the island was cut off.",
  },
  "dense-rainforest-canopy": {
    id: "dense-rainforest-canopy",
    title: "Dense Rainforest Canopy",
    cue: "Warm rain, tall trees, and a closed green roof.",
  },
  "desert-rain-shadow": {
    id: "desert-rain-shadow",
    title: "Desert & Rain Shadow",
    cue: "Dry air, scarce water, and open dusty ground.",
  },
  "cold-ocean-upwelling": {
    id: "cold-ocean-upwelling",
    title: "Cold Ocean Upwelling",
    cue: "Cold, food-rich seas rising along the coast.",
  },
  "savanna-open-grassland": {
    id: "savanna-open-grassland",
    title: "Savanna & Open Grassland",
    cue: "Wide grass, scattered trees, and a wet-dry year.",
  },
  "wetlands-river-basins": {
    id: "wetlands-river-basins",
    title: "Wetlands & River Basins",
    cue: "Slow water, marshes, and flooded banks.",
  },
  "temperate-woodland": {
    id: "temperate-woodland",
    title: "Temperate Woodland",
    cue: "Seasonal woods with warm summers and cold winters.",
  },
  "coral-reefs-kelp": {
    id: "coral-reefs-kelp",
    title: "Coral Reefs & Kelp",
    cue: "Shallow coastal gardens of reef, kelp, or seagrass.",
  },
  "biogeographic-crossroads": {
    id: "biogeographic-crossroads",
    title: "Biogeographic Crossroads",
    cue: "Deep seas kept Asian and island life apart.",
  },
  "seasonal-flyways": {
    id: "seasonal-flyways",
    title: "Seasonal Flyways",
    cue: "Long journeys timed to seasons and stopover shores.",
  },
};

/**
 * Primary Nature Driver for every catalog species.
 * Assignments follow each species' verified whyHere, biomeCue, field note, realm,
 * and micro-endemic status. One driver per species; never a fabricated habitat.
 */
const WAVE350_WHY_HERE = wave350WhyHere as Record<string, WhyHereDriverId>;
const WAVE750_WHY_HERE = wave750WhyHere as Record<string, WhyHereDriverId>;

export const SPECIES_WHY_HERE_DRIVER: Record<string, WhyHereDriverId> = {
  "emperor-penguin": "stable-polar-sea-ice",
  "snowy-owl": "stable-polar-sea-ice",
  "atlantic-puffin": "cold-ocean-upwelling",
  "bald-eagle": "wetlands-river-basins",
  "northern-cardinal": "temperate-woodland",
  "harpy-eagle": "dense-rainforest-canopy",
  "resplendent-quetzal": "dense-rainforest-canopy",
  "scarlet-macaw": "dense-rainforest-canopy",
  "toco-toucan": "savanna-open-grassland",
  "andean-condor": "high-altitude-cliffs",
  secretarybird: "savanna-open-grassland",
  shoebill: "wetlands-river-basins",
  "indian-peafowl": "savanna-open-grassland",
  "rhinoceros-hornbill": "dense-rainforest-canopy",
  "superb-lyrebird": "temperate-woodland",
  kea: "high-altitude-cliffs",
  kakapo: "ancient-island-isolation",
  "wandering-albatross": "cold-ocean-upwelling",
  "blue-footed-booby": "cold-ocean-upwelling",
  "snow-leopard": "high-altitude-cliffs",
  "giant-panda": "temperate-woodland",
  "polar-bear": "stable-polar-sea-ice",
  "arctic-fox": "stable-polar-sea-ice",
  "grizzly-bear": "temperate-woodland",
  "american-bison": "savanna-open-grassland",
  jaguar: "dense-rainforest-canopy",
  capybara: "wetlands-river-basins",
  "giant-anteater": "savanna-open-grassland",
  "african-bush-elephant": "savanna-open-grassland",
  "mountain-gorilla": "dense-rainforest-canopy",
  okapi: "dense-rainforest-canopy",
  "ring-tailed-lemur": "ancient-island-isolation",
  "bengal-tiger": "dense-rainforest-canopy",
  "bornean-orangutan": "dense-rainforest-canopy",
  "red-panda": "temperate-woodland",
  "red-kangaroo": "desert-rain-shadow",
  platypus: "wetlands-river-basins",
  "tasmanian-devil": "ancient-island-isolation",
  koala: "temperate-woodland",
  "komodo-dragon": "biogeographic-crossroads",
  "galapagos-tortoise": "ancient-island-isolation",
  "marine-iguana": "cold-ocean-upwelling",
  tuatara: "ancient-island-isolation",
  axolotl: "wetlands-river-basins",
  "saltwater-crocodile": "wetlands-river-basins",
  "giant-sequoia": "temperate-woodland",
  "african-baobab": "savanna-open-grassland",
  welwitschia: "desert-rain-shadow",
  rafflesia: "dense-rainforest-canopy",
  "blue-whale": "cold-ocean-upwelling",
  "california-condor": "high-altitude-cliffs",
  hoatzin: "wetlands-river-basins",
  "keel-billed-toucan": "dense-rainforest-canopy",
  "andean-cock-of-the-rock": "dense-rainforest-canopy",
  "greater-bird-of-paradise": "dense-rainforest-canopy",
  "philippine-eagle": "ancient-island-isolation",
  "himalayan-monal": "high-altitude-cliffs",
  kagu: "ancient-island-isolation",
  "new-caledonian-crow": "ancient-island-isolation",
  "snow-petrel": "stable-polar-sea-ice",
  pronghorn: "savanna-open-grassland",
  "fennec-fox": "desert-rain-shadow",
  addax: "desert-rain-shadow",
  "wild-bactrian-camel": "desert-rain-shadow",
  "alpine-ibex": "high-altitude-cliffs",
  "giant-river-otter": "wetlands-river-basins",
  vicuna: "high-altitude-cliffs",
  "spectacled-bear": "dense-rainforest-canopy",
  fossa: "ancient-island-isolation",
  "aye-aye": "ancient-island-isolation",
  gelada: "high-altitude-cliffs",
  "proboscis-monkey": "wetlands-river-basins",
  "sunda-pangolin": "dense-rainforest-canopy",
  "clouded-leopard": "dense-rainforest-canopy",
  babirusa: "biogeographic-crossroads",
  "spectral-tarsier": "biogeographic-crossroads",
  "hawaiian-monk-seal": "coral-reefs-kelp",
  "weddell-seal": "stable-polar-sea-ice",
  "leopard-seal": "stable-polar-sea-ice",
  "gila-monster": "desert-rain-shadow",
  "thorny-devil": "desert-rain-shadow",
  "aldabra-giant-tortoise": "ancient-island-isolation",
  narwhal: "stable-polar-sea-ice",
  "coconut-crab": "coral-reefs-kelp",
  "socotra-dragon-blood-tree": "ancient-island-isolation",
  "antarctic-hair-grass": "stable-polar-sea-ice",
  "lord-howe-island-stick-insect": "ancient-island-isolation",
  "galapagos-penguin": "cold-ocean-upwelling",
  maleo: "biogeographic-crossroads",
  "andean-flamingo": "wetlands-river-basins",
  oilbird: "dense-rainforest-canopy",
  wrybill: "wetlands-river-basins",
  "namaqua-sandgrouse": "desert-rain-shadow",
  gemsbok: "desert-rain-shadow",
  "lowland-anoa": "biogeographic-crossroads",
  quokka: "ancient-island-isolation",
  "saiga-antelope": "desert-rain-shadow",
  olm: "wetlands-river-basins",
  "puya-raimondii": "high-altitude-cliffs",
  "bar-tailed-godwit": "seasonal-flyways",
  "pallas-cat": "desert-rain-shadow",
  "przewalskis-horse": "desert-rain-shadow",
  "corsac-fox": "desert-rain-shadow",
  "goitered-gazelle": "desert-rain-shadow",
  argali: "high-altitude-cliffs",
  markhor: "high-altitude-cliffs",
  "siberian-musk-deer": "temperate-woodland",
  "baikal-seal": "wetlands-river-basins",
  "stellers-sea-eagle": "cold-ocean-upwelling",
  wolverine: "temperate-woodland",
  beluga: "stable-polar-sea-ice",
  walrus: "stable-polar-sea-ice",
  muskox: "stable-polar-sea-ice",
  "red-crowned-crane": "wetlands-river-basins",
  guanaco: "desert-rain-shadow",
  "patagonian-mara": "desert-rain-shadow",
  "magellanic-penguin": "cold-ocean-upwelling",
  huemul: "high-altitude-cliffs",
  kodkod: "temperate-woodland",
  "southern-right-whale": "cold-ocean-upwelling",
  "darwins-rhea": "desert-rain-shadow",
  "king-penguin": "cold-ocean-upwelling",
  "magellanic-woodpecker": "temperate-woodland",
  "pygmy-hippopotamus": "wetlands-river-basins",
  "white-bellied-pangolin": "dense-rainforest-canopy",
  "african-grey-parrot": "dense-rainforest-canopy",
  mandrill: "dense-rainforest-canopy",
  bongo: "dense-rainforest-canopy",
  "african-manatee": "wetlands-river-basins",
  "iberian-lynx": "temperate-woodland",
  "european-bison": "temperate-woodland",
  "barbary-macaque": "temperate-woodland",
  "mediterranean-monk-seal": "coral-reefs-kelp",
  "east-caucasian-tur": "high-altitude-cliffs",
  "gran-canaria-giant-lizard": "ancient-island-isolation",
  "spanish-imperial-eagle": "temperate-woodland",
  "hawaiian-goose": "ancient-island-isolation",
  "satin-bowerbird": "temperate-woodland",
  dugong: "coral-reefs-kelp",
  "fiji-crested-iguana": "ancient-island-isolation",
  "southern-cassowary": "dense-rainforest-canopy",
  "ocean-sunfish": "cold-ocean-upwelling",
  "whale-shark": "coral-reefs-kelp",
  "leatherback-sea-turtle": "cold-ocean-upwelling",
  vaquita: "cold-ocean-upwelling",
  coelacanth: "ancient-island-isolation",
  "maned-wolf": "savanna-open-grassland",
  "greater-roadrunner": "desert-rain-shadow",
  "hyacinth-macaw": "wetlands-river-basins",
  "humboldt-penguin": "cold-ocean-upwelling",
  ...WAVE350_WHY_HERE,
  ...WAVE750_WHY_HERE,
};

/** Drivers that can feel like the same story, so they never share a 3-choice set. */
const OVERLAPPING_DRIVERS: Record<WhyHereDriverId, WhyHereDriverId[]> = {
  "high-altitude-cliffs": ["temperate-woodland"],
  "stable-polar-sea-ice": ["cold-ocean-upwelling"],
  "ancient-island-isolation": ["biogeographic-crossroads", "coral-reefs-kelp"],
  "dense-rainforest-canopy": ["wetlands-river-basins"],
  "desert-rain-shadow": ["savanna-open-grassland"],
  "cold-ocean-upwelling": ["stable-polar-sea-ice", "coral-reefs-kelp", "seasonal-flyways"],
  "savanna-open-grassland": ["desert-rain-shadow", "wetlands-river-basins"],
  "wetlands-river-basins": ["dense-rainforest-canopy", "savanna-open-grassland", "seasonal-flyways"],
  "temperate-woodland": ["high-altitude-cliffs"],
  "coral-reefs-kelp": ["cold-ocean-upwelling", "ancient-island-isolation"],
  "biogeographic-crossroads": ["ancient-island-isolation"],
  "seasonal-flyways": ["wetlands-river-basins", "cold-ocean-upwelling"],
};

export function isWhyHereDriverId(value: unknown): value is WhyHereDriverId {
  return typeof value === "string" && (WHY_HERE_DRIVER_IDS as readonly string[]).includes(value);
}

export function whyHereDriverForSpecies(speciesId: string): WhyHereDriver {
  const driverId = SPECIES_WHY_HERE_DRIVER[speciesId];
  if (!driverId) {
    throw new Error(`No Why Here driver mapped for species: ${speciesId}`);
  }
  return WHY_HERE_DRIVERS[driverId];
}

export function whyHereQuestion(commonName: string, insideRange = true): string {
  if (!insideRange) return `Why does the ${commonName} live where it does?`;
  return `Why does the ${commonName} thrive here?`;
}

export function whyHereSeed(input: { speciesId: string; date?: string; mode?: GameMode | string }): string {
  if (input.date) return `${input.date}:${input.speciesId}`;
  return `${input.mode ?? "daily"}:${input.speciesId}`;
}

function shuffleWithSeed<T>(items: T[], seed: string): T[] {
  const rng = mulberry32(hashString(seed));
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

export function whyHereDistractorPool(correctId: WhyHereDriverId): WhyHereDriverId[] {
  const blocked = new Set<WhyHereDriverId>([correctId, ...OVERLAPPING_DRIVERS[correctId]]);
  return WHY_HERE_DRIVER_IDS.filter((id) => !blocked.has(id));
}

export function buildWhyHereRound(input: {
  species: Pick<Species, "id" | "commonName">;
  date?: string;
  mode?: GameMode | string;
  insideRange?: boolean;
}): WhyHereRound {
  const correct = whyHereDriverForSpecies(input.species.id);
  const seed = whyHereSeed({ speciesId: input.species.id, date: input.date, mode: input.mode });
  const distractors = shuffleWithSeed(whyHereDistractorPool(correct.id), `${seed}:distractors`).slice(0, 2);
  if (distractors.length !== 2) {
    throw new Error(`Need two distinct Why Here distractors for ${input.species.id}`);
  }
  const options = shuffleWithSeed(
    [correct.id, ...distractors].map((id) => ({
      ...WHY_HERE_DRIVERS[id],
      correct: id === correct.id,
    })),
    `${seed}:order`,
  );
  return {
    speciesId: input.species.id,
    seed,
    question: whyHereQuestion(input.species.commonName, input.insideRange !== false),
    correctId: correct.id,
    options,
  };
}

export function gradeWhyHereChoice(round: WhyHereRound, driverId: string): WhyHereOutcome {
  return driverId === round.correctId ? "correct" : "wrong";
}

export function instinctSealFromGuesses(guesses: Array<Pick<RoundGuess, "whyHereOutcome">>): {
  answered: number;
  correct: number;
  total: number;
  played: boolean;
} {
  const total = guesses.length;
  let answered = 0;
  let correct = 0;
  for (const guess of guesses) {
    if (guess.whyHereOutcome === "correct" || guess.whyHereOutcome === "wrong") {
      answered += 1;
      if (guess.whyHereOutcome === "correct") correct += 1;
    }
  }
  return { answered, correct, total, played: answered > 0 };
}

export function formatInstinctSeal(guesses: Array<Pick<RoundGuess, "whyHereOutcome">>): string | null {
  const seal = instinctSealFromGuesses(guesses);
  if (!seal.played) return null;
  return `${seal.correct}/${seal.total} Instinct`;
}
