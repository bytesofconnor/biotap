import { SPECIES_BY_ID, SPECIES_CATALOG } from "@/data";
import { BIOTAP_EPOCH, daysBetween, hashString, isIsoDate, mulberry32, puzzleNumberForDate, todayIso } from "@/domain/daily";
import { publishedConnectionsId } from "@/domain/publishedSchedule";
import { LIVE_SCHEDULE_START, selectScheduledConnectionsId } from "@/domain/speciesSchedule";
import { CONNECTIONS_EXTRA_PUZZLES } from "@/domain/connectionsExtra";

export const CONNECTIONS_MAX_MISTAKES = 3;
export const CONNECTIONS_GROUP_SIZE = 3;
export const CONNECTIONS_GROUP_COUNT = 3;
export const CONNECTIONS_TILE_COUNT = 9;

export type ConnectionsTier = 1 | 2 | 3;

export type ConnectionsGroup = {
  id: string;
  title: string;
  tier: ConnectionsTier;
  insight: string;
  speciesIds: readonly [string, string, string];
};

export type ConnectionsPuzzle = {
  id: string;
  title: string;
  groups: readonly [ConnectionsGroup, ConnectionsGroup, ConnectionsGroup];
};

export type ConnectionsGuessResult =
  | { kind: "correct"; group: ConnectionsGroup }
  | { kind: "one-away" }
  | { kind: "wrong" }
  | { kind: "already-guessed" }
  | { kind: "invalid" };

export type ConnectionsShareGuess = {
  speciesIds: readonly string[];
};

const TIER_EMOJI: Record<ConnectionsTier, string> = {
  1: "🟨",
  2: "🟩",
  3: "🟦",
};

export const CONNECTIONS_TIER_META: Record<
  ConnectionsTier,
  { label: string; emoji: string; amber: string; ink: string }
> = {
  1: { label: "Warm Amber", emoji: "🟨", amber: "#E5B35C", ink: "#1A1206" },
  2: { label: "Sage Green", emoji: "🟩", amber: "#7DCEA0", ink: "#062014" },
  3: { label: "Ocean Blue", emoji: "🟦", amber: "#6CB4E0", ink: "#04141E" },
};

function group(
  id: string,
  title: string,
  tier: ConnectionsTier,
  insight: string,
  speciesIds: readonly [string, string, string],
): ConnectionsGroup {
  return { id, title, tier, insight, speciesIds };
}

/**
 * Curated 3×3 boards. Every species is a real catalog ID, and each board was
 * checked so a species belongs to only one of that day's three groups.
 */
const CONNECTIONS_CORE_PUZZLES: readonly ConnectionsPuzzle[] = [
  {
    id: "first-light",
    title: "First Light",
    groups: [
      group(
        "first-light-flightless",
        "Flightless Birds",
        1,
        "These birds gave up flying for swimming, climbing, or running, so their wings became paddles, stubs, or balance tools.",
        ["kakapo", "emperor-penguin", "southern-cassowary"],
      ),
      group(
        "first-light-heights",
        "High-Country Specialists",
        2,
        "Thin air and steep ground favor sure feet, dense coats, and bodies built for cold heights.",
        ["snow-leopard", "alpine-ibex", "vicuna"],
      ),
      group(
        "first-light-colors",
        "Named After a Color",
        3,
        "Each common name advertises a signature color, from a red kangaroo to a blue-footed booby.",
        ["red-kangaroo", "red-crowned-crane", "blue-footed-booby"],
      ),
    ],
  },
  {
    id: "water-lines",
    title: "Water Lines",
    groups: [
      group(
        "water-lines-penguins",
        "Penguins",
        1,
        "Penguins are flightless swimming birds, from Antarctic ice to equatorial islands and cold southern coasts.",
        ["emperor-penguin", "galapagos-penguin", "magellanic-penguin"],
      ),
      group(
        "water-lines-rivers",
        "River Mammals",
        2,
        "These mammals live in or beside rivers, using water as a highway, pantry, and hiding place.",
        ["giant-river-otter", "capybara", "african-manatee"],
      ),
      group(
        "water-lines-bills",
        "Famous Oversized Bills",
        3,
        "Their huge bills are the first thing you notice, used for fruit, fish, or a sudden swamp strike.",
        ["toco-toucan", "keel-billed-toucan", "shoebill"],
      ),
    ],
  },
  {
    id: "record-holders",
    title: "Record Holders",
    groups: [
      group(
        "record-holders-bears",
        "Bears",
        1,
        "All three are true bears, from polar ice and grizzly rivers to the spectacled forests of the Andes.",
        ["polar-bear", "grizzly-bear", "spectacled-bear"],
      ),
      group(
        "record-holders-eagles",
        "Eagles",
        2,
        "These eagles hunt with huge talons, from salmon rivers to rainforest canopy and remote island forest.",
        ["bald-eagle", "harpy-eagle", "philippine-eagle"],
      ),
      group(
        "record-holders-marsupials",
        "Marsupials",
        3,
        "Marsupials raise tiny newborns in a pouch, a body plan that thrived in Australia and nearby islands.",
        ["red-kangaroo", "koala", "quokka"],
      ),
    ],
  },
  {
    id: "sure-feet",
    title: "Sure Feet",
    groups: [
      group(
        "sure-feet-goats",
        "Wild Goats and Sheep",
        1,
        "These cliff animals share split hooves, gripping pads, and horns built for mountain fights.",
        ["alpine-ibex", "markhor", "argali"],
      ),
      group(
        "sure-feet-parrots",
        "Parrots",
        2,
        "Parrots share hooked bills and clever feet, from scarlet macaw flocks to the hyacinth macaw.",
        ["scarlet-macaw", "hyacinth-macaw", "african-grey-parrot"],
      ),
      group(
        "sure-feet-canids",
        "Wild Dogs and Foxes",
        3,
        "These foxes are canids: long-legged hunters with keen noses and a dog-like family tree.",
        ["fennec-fox", "corsac-fox", "arctic-fox"],
      ),
    ],
  },
  {
    id: "after-dark",
    title: "After Dark",
    groups: [
      group(
        "after-dark-night",
        "Active in the Dark",
        1,
        "Night hunters, cave dwellers, and dusk fruit-eaters do their best work when the sun is gone.",
        ["oilbird", "fennec-fox", "kodkod"],
      ),
      group(
        "after-dark-islands",
        "Island Endemics",
        2,
        "Each lives only on its home islands, where isolation wrote a very local evolutionary story.",
        ["kagu", "komodo-dragon", "marine-iguana"],
      ),
      group(
        "after-dark-patterns",
        "Showstopper Patterns",
        3,
        "Bold color patches, eye-spots, and blue feet make these animals easy to recognize at a glance.",
        ["indian-peafowl", "mandrill", "blue-footed-booby"],
      ),
    ],
  },
  {
    id: "ice-and-open",
    title: "Ice and Open Ground",
    groups: [
      group(
        "ice-and-open-sea-ice",
        "Polar Sea-Ice Specialists",
        1,
        "They hunt, breed, or raise young on sea ice, a frozen platform that is shrinking in a warming world.",
        ["polar-bear", "emperor-penguin", "walrus"],
      ),
      group(
        "ice-and-open-runners",
        "Open-Country Runners",
        2,
        "Wide plains and dry scrub reward long legs, quick bursts, and a life lived mostly on the ground.",
        ["pronghorn", "darwins-rhea", "greater-roadrunner"],
      ),
      group(
        "ice-and-open-giants",
        "Giants of the Open Ocean",
        3,
        "These ocean giants roam far from shore, feeding on krill, plankton, or the open-water food web.",
        ["blue-whale", "southern-right-whale", "whale-shark"],
      ),
    ],
  },
  {
    id: "dry-and-far",
    title: "Dry Ground, Far Seas",
    groups: [
      group(
        "dry-and-far-flightless",
        "Flightless Birds",
        1,
        "Without useful flight, these birds nest on ice, climb island trees, or sprint across rainforest and coast.",
        ["kakapo", "southern-cassowary", "humboldt-penguin"],
      ),
      group(
        "dry-and-far-desert",
        "Desert Survivors",
        2,
        "Desert animals stretch water, shade, and sparse food with pale coats, spines, or clever timing.",
        ["addax", "gemsbok", "thorny-devil"],
      ),
      group(
        "dry-and-far-colors",
        "Named After a Color",
        3,
        "Red, white, and cardinal red are written right into these common names.",
        ["red-panda", "northern-cardinal", "white-bellied-pangolin"],
      ),
    ],
  },
  {
    id: "family-trees",
    title: "Family Trees",
    groups: [
      group(
        "family-trees-cats",
        "Large Wild Cats",
        1,
        "These large cats hunt by stealth, from snow ridges and tiger grass to jaguar rivers.",
        ["snow-leopard", "jaguar", "bengal-tiger"],
      ),
      group(
        "family-trees-monkeys",
        "Monkeys",
        2,
        "Monkeys live in troops, using tails, cheek pouches, or highland grass to make a living together.",
        ["proboscis-monkey", "mandrill", "barbary-macaque"],
      ),
      group(
        "family-trees-seals",
        "True Seals",
        3,
        "True seals lack ear flaps and wriggle on land, from Antarctic ice to warm reefs and island beaches.",
        ["weddell-seal", "leopard-seal", "hawaiian-monk-seal"],
      ),
    ],
  },
  {
    id: "hidden-armor",
    title: "Hidden Armor",
    groups: [
      group(
        "hidden-armor-shells",
        "Walking Armor",
        1,
        "Scales and shells turn the body into a shield, whether the animal rolls up or simply waits inside.",
        ["sunda-pangolin", "white-bellied-pangolin", "galapagos-tortoise"],
      ),
      group(
        "hidden-armor-waders",
        "Wading Birds",
        2,
        "Long legs and patient steps let these birds hunt or feed in marshes, salt lakes, and gravel rivers.",
        ["shoebill", "andean-flamingo", "red-crowned-crane"],
      ),
      group(
        "hidden-armor-primates",
        "Forest Primates",
        3,
        "These primates climb, tap wood, or troop through forest, each with a very different social life.",
        ["mountain-gorilla", "bornean-orangutan", "ring-tailed-lemur"],
      ),
    ],
  },
  {
    id: "high-and-deep",
    title: "High Lakes, Deep Rivers",
    groups: [
      group(
        "high-and-deep-penguins",
        "Penguins",
        1,
        "From subantarctic beaches to cold currents, penguins hunt by swimming, never flying.",
        ["king-penguin", "magellanic-penguin", "humboldt-penguin"],
      ),
      group(
        "high-and-deep-andes",
        "High Andes Life",
        2,
        "Thin Andean air shapes fine wool, salt-lake flamingos, and condor wings built for rising air.",
        ["vicuna", "andean-condor", "andean-flamingo"],
      ),
      group(
        "high-and-deep-display",
        "Birds of Display",
        3,
        "Plumes, fans, and glittering trains turn courtship into a show that people travel far to witness.",
        ["indian-peafowl", "greater-bird-of-paradise", "resplendent-quetzal"],
      ),
    ],
  },
  {
    id: "canopy-and-cold",
    title: "Canopy and Cold",
    groups: [
      group(
        "canopy-and-cold-savanna",
        "Savanna Icons",
        1,
        "Open African country is written on elephants, secretarybirds, and gemsbok.",
        ["african-bush-elephant", "secretarybird", "gemsbok"],
      ),
      group(
        "canopy-and-cold-canopy",
        "Canopy Dwellers",
        2,
        "Harpy eagles, hornbills, and orangutans all make their living high in the trees.",
        ["harpy-eagle", "rhinoceros-hornbill", "bornean-orangutan"],
      ),
      group(
        "canopy-and-cold-brains",
        "Brainy Birds",
        3,
        "Tool-making, problem-solving, and mimicry show how flexible a bird brain can be.",
        ["new-caledonian-crow", "kea", "african-grey-parrot"],
      ),
    ],
  },
  {
    id: "pouches-and-horns",
    title: "Pouches and Horns",
    groups: [
      group(
        "pouches-and-horns-marsupials",
        "Marsupials",
        1,
        "Kangaroos, koalas, and quokkas all start life tiny and finish growing in a pouch.",
        ["red-kangaroo", "koala", "quokka"],
      ),
      group(
        "pouches-and-horns-grazers",
        "Horned Open-Country Grazers",
        2,
        "Bison, muskoxen, and gemsbok wear horns and crop grass or steppe plants in herds.",
        ["american-bison", "muskox", "gemsbok"],
      ),
      group(
        "pouches-and-horns-parrots",
        "Parrots",
        3,
        "Macaws and the alpine kea are parrots, sharing hooked bills and famously clever feet.",
        ["scarlet-macaw", "hyacinth-macaw", "kea"],
      ),
    ],
  },
  {
    id: "old-and-high",
    title: "Old Lines, High Places",
    groups: [
      group(
        "old-and-high-flightless",
        "Flightless Birds",
        1,
        "Emperors, king penguins, and kakapo all live without useful flight.",
        ["emperor-penguin", "king-penguin", "kakapo"],
      ),
      group(
        "old-and-high-mountains",
        "High-Altitude Mountain Climbers",
        2,
        "Snow leopards, monals, and geladas are built for thin air, steep rock, and cold ridges.",
        ["snow-leopard", "himalayan-monal", "gelada"],
      ),
      group(
        "old-and-high-colors",
        "Named After a Color",
        3,
        "A red kangaroo, a red-crowned crane, and a blue-footed booby wear their colors in the name.",
        ["red-kangaroo", "red-crowned-crane", "blue-footed-booby"],
      ),
    ],
  },
  {
    id: "salt-and-scale",
    title: "Salt and Scale",
    groups: [
      group(
        "salt-and-scale-pinnipeds",
        "Seals and Walruses",
        1,
        "Pinnipeds haul out to rest, from walrus ice to monk-seal reefs and cold southern beaches.",
        ["walrus", "weddell-seal", "hawaiian-monk-seal"],
      ),
      group(
        "salt-and-scale-cetaceans",
        "Whales and Porpoises",
        2,
        "These cetaceans breathe air but live fully in water, from blue-whale oceans to Arctic ice edges.",
        ["blue-whale", "beluga", "narwhal"],
      ),
      group(
        "salt-and-scale-reptiles",
        "Big Reptiles",
        3,
        "Crocodiles, Komodo dragons, and Gila monsters are reptiles built to hunt, ambush, or endure heat.",
        ["saltwater-crocodile", "komodo-dragon", "gila-monster"],
      ),
    ],
  },
  {
    id: "extremes",
    title: "Extremes",
    groups: [
      group(
        "extremes-desert",
        "Desert Survivors",
        1,
        "Fox ears, pale antelope coats, and dew-drinking spines all solve desert scarcity.",
        ["fennec-fox", "addax", "thorny-devil"],
      ),
      group(
        "extremes-rainforest",
        "Rainforest Residents",
        2,
        "Okapi stripes, rafflesia blooms, and pygmy hippos belong to humid tropical forest.",
        ["okapi", "rafflesia", "pygmy-hippopotamus"],
      ),
      group(
        "extremes-soarers",
        "Masters of the Air",
        3,
        "Condors and albatrosses ride rising air or ocean wind instead of flapping every mile.",
        ["andean-condor", "california-condor", "wandering-albatross"],
      ),
    ],
  },
  {
    id: "names-and-nests",
    title: "Names and Nests",
    groups: [
      group(
        "names-and-nests-canids",
        "Wild Dogs and Foxes",
        1,
        "These three foxes share the dog family, even when they hunt alone across desert, ice, and steppe.",
        ["fennec-fox", "arctic-fox", "corsac-fox"],
      ),
      group(
        "names-and-nests-bills",
        "Famous Oversized Bills",
        2,
        "Toucans and hornbills carry bills so large they look almost unreal.",
        ["toco-toucan", "keel-billed-toucan", "rhinoceros-hornbill"],
      ),
      group(
        "names-and-nests-islands",
        "Island-Only Birds",
        3,
        "Kakapo, kagu, and Hawaiian geese evolved on islands and still live only there.",
        ["kakapo", "kagu", "hawaiian-goose"],
      ),
    ],
  },
];

export const CONNECTIONS_PUZZLES: readonly ConnectionsPuzzle[] = [
  ...CONNECTIONS_CORE_PUZZLES,
  ...CONNECTIONS_EXTRA_PUZZLES,
];

const LEGACY_CONNECTIONS_COUNT = CONNECTIONS_CORE_PUZZLES.length;

export function connectionsPuzzleById(id: string): ConnectionsPuzzle | undefined {
  return CONNECTIONS_PUZZLES.find((puzzle) => puzzle.id === id);
}

export function connectionsPuzzleIndexForDate(date: string): number {
  if (!isIsoDate(date)) {
    throw new Error(`Invalid ISO date: ${date}`);
  }
  const offset = daysBetween(BIOTAP_EPOCH, date);
  const length = date <= "2027-01-01" ? LEGACY_CONNECTIONS_COUNT : CONNECTIONS_PUZZLES.length;
  return ((offset % length) + length) % length;
}

export function connectionsPuzzleForDate(date: string): ConnectionsPuzzle {
  const published = publishedConnectionsId(date);
  if (published) {
    const puzzle = connectionsPuzzleById(published);
    if (puzzle) return puzzle;
  }
  if (date >= LIVE_SCHEDULE_START) {
    const puzzle = connectionsPuzzleById(selectScheduledConnectionsId(SPECIES_CATALOG, date));
    if (puzzle) return puzzle;
  }
  const library = date <= "2027-01-01" ? CONNECTIONS_CORE_PUZZLES : CONNECTIONS_PUZZLES;
  return library[connectionsPuzzleIndexForDate(date)]!;
}

export function connectionsPuzzleNumber(date: string): number {
  return puzzleNumberForDate(date);
}

export function todayConnectionsDate(now = new Date()): string {
  return todayIso(now);
}

export function speciesIdsForPuzzle(puzzle: ConnectionsPuzzle): string[] {
  return puzzle.groups.flatMap((entry) => [...entry.speciesIds]);
}

export function groupForSpecies(puzzle: ConnectionsPuzzle, speciesId: string): ConnectionsGroup | undefined {
  return puzzle.groups.find((entry) => entry.speciesIds.includes(speciesId));
}

export function shuffleSpeciesIds(ids: readonly string[], seedKey: string): string[] {
  const rng = mulberry32(hashString(seedKey));
  const next = [...ids];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [next[i], next[j]] = [next[j]!, next[i]!];
  }
  return next;
}

export function shuffledSpeciesIds(puzzle: ConnectionsPuzzle, seedKey: string): string[] {
  return shuffleSpeciesIds(speciesIdsForPuzzle(puzzle), `connections:${puzzle.id}:${seedKey}`);
}

export function normalizeGuess(speciesIds: readonly string[]): string[] {
  return [...speciesIds].map((id) => id.trim()).filter(Boolean).sort();
}

export function guessKey(speciesIds: readonly string[]): string {
  return normalizeGuess(speciesIds).join("|");
}

export function evaluateConnectionsGuess(
  puzzle: ConnectionsPuzzle,
  selectedIds: readonly string[],
  solvedGroupIds: readonly string[],
  previousGuesses: readonly (readonly string[])[] = [],
): ConnectionsGuessResult {
  const unique = [...new Set(selectedIds)];
  if (unique.length !== CONNECTIONS_GROUP_SIZE) return { kind: "invalid" };
  if (unique.some((id) => !SPECIES_BY_ID[id] || !groupForSpecies(puzzle, id))) return { kind: "invalid" };
  if (previousGuesses.some((guess) => guessKey(guess) === guessKey(unique))) return { kind: "already-guessed" };

  const solved = new Set(solvedGroupIds);
  const remainingGroups = puzzle.groups.filter((entry) => !solved.has(entry.id));
  const exact = remainingGroups.find((entry) => entry.speciesIds.every((id) => unique.includes(id)));
  if (exact) return { kind: "correct", group: exact };

  const oneAway = remainingGroups.some((entry) => unique.filter((id) => entry.speciesIds.includes(id)).length === CONNECTIONS_GROUP_SIZE - 1);
  return oneAway ? { kind: "one-away" } : { kind: "wrong" };
}

export function remainingSpeciesIds(puzzle: ConnectionsPuzzle, solvedGroupIds: readonly string[]): string[] {
  const solved = new Set(solvedGroupIds);
  return puzzle.groups.filter((entry) => !solved.has(entry.id)).flatMap((entry) => [...entry.speciesIds]);
}

export function nextConnectionsHintGroup(
  puzzle: ConnectionsPuzzle,
  solvedGroupIds: readonly string[],
  hintedGroupIds: readonly string[] = [],
): ConnectionsGroup | undefined {
  const solved = new Set(solvedGroupIds);
  const hinted = new Set(hintedGroupIds);
  return puzzle.groups.find((entry) => !solved.has(entry.id) && !hinted.has(entry.id));
}

export function formatConnectionsShareText(input: {
  puzzleNumber: number;
  guesses: readonly ConnectionsShareGuess[];
  puzzle: ConnectionsPuzzle;
  solvedCount: number;
  won: boolean;
  origin?: string;
}): string {
  const score = `${input.solvedCount}/${CONNECTIONS_GROUP_COUNT}`;
  const rows = input.guesses.map((guess) =>
    guess.speciesIds
      .map((speciesId) => {
        const group = groupForSpecies(input.puzzle, speciesId);
        return group ? TIER_EMOJI[group.tier] : "⬛";
      })
      .join(""),
  );
  const origin = (input.origin ?? "https://biotap-zeta.vercel.app").replace(/\/$/, "");
  return [`Wallacea Connections #${input.puzzleNumber} · ${score}`, ...rows, `${origin}/connections`].join("\n");
}

export function connectionsShareEmoji(tier: ConnectionsTier): string {
  return TIER_EMOJI[tier];
}

export function connectionsModeScore(solvedCount: number, won: boolean): number {
  if (won) return CONNECTIONS_GROUP_COUNT;
  return Math.max(0, Math.min(CONNECTIONS_GROUP_COUNT, Math.round(solvedCount)));
}

export type ConnectionsSilhouette =
  | "Bird"
  | "Mammal"
  | "Reptile"
  | "Amphibian"
  | "Fish"
  | "Marine"
  | "Invertebrate"
  | "Plant";

const AMPHIBIAN_IDS = new Set(["axolotl", "olm"]);
const FISH_IDS = new Set(["ocean-sunfish", "whale-shark", "coelacanth"]);
const INVERTEBRATE_IDS = new Set(["coconut-crab", "lord-howe-island-stick-insect"]);
const PLANT_IDS = new Set([
  "giant-sequoia",
  "african-baobab",
  "welwitschia",
  "rafflesia",
  "socotra-dragon-blood-tree",
  "antarctic-hair-grass",
  "puya-raimondii",
]);
const MARINE_MAMMAL_IDS = new Set(["blue-whale", "leopard-seal", "narwhal", "southern-right-whale", "beluga", "vaquita"]);

export function connectionsSilhouetteFor(species: { id: string; taxon: string }): ConnectionsSilhouette {
  if (AMPHIBIAN_IDS.has(species.id)) return "Amphibian";
  if (FISH_IDS.has(species.id)) return "Fish";
  if (INVERTEBRATE_IDS.has(species.id)) return "Invertebrate";
  if (PLANT_IDS.has(species.id)) return "Plant";
  if (MARINE_MAMMAL_IDS.has(species.id)) return "Marine";
  if (species.taxon === "Birds") return "Bird";
  if (species.taxon === "Mammals") return "Mammal";
  if (species.taxon === "Reptiles & Amphibians") return "Reptile";
  if (species.taxon === "Marine & Plants") return "Marine";
  return "Mammal";
}

