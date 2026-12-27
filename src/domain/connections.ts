import { SPECIES_BY_ID } from "@/data";
import { BIOTAP_EPOCH, daysBetween, hashString, isIsoDate, mulberry32, puzzleNumberForDate, todayIso } from "@/domain/daily";

export const CONNECTIONS_MAX_MISTAKES = 4;
export const CONNECTIONS_GROUP_SIZE = 4;
export const CONNECTIONS_TILE_COUNT = 16;

export type ConnectionsTier = 1 | 2 | 3 | 4;

export type ConnectionsGroup = {
  id: string;
  title: string;
  tier: ConnectionsTier;
  insight: string;
  speciesIds: readonly [string, string, string, string];
};

export type ConnectionsPuzzle = {
  id: string;
  title: string;
  groups: readonly [ConnectionsGroup, ConnectionsGroup, ConnectionsGroup, ConnectionsGroup];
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
  4: "🟪",
};

export const CONNECTIONS_TIER_META: Record<
  ConnectionsTier,
  { label: string; emoji: string; amber: string; ink: string }
> = {
  1: { label: "Warm Amber", emoji: "🟨", amber: "#E5B35C", ink: "#1A1206" },
  2: { label: "Sage Green", emoji: "🟩", amber: "#7DCEA0", ink: "#062014" },
  3: { label: "Ocean Blue", emoji: "🟦", amber: "#6CB4E0", ink: "#04141E" },
  4: { label: "Deep Plum", emoji: "🟪", amber: "#C39BD3", ink: "#1A0C22" },
};

function group(
  id: string,
  title: string,
  tier: ConnectionsTier,
  insight: string,
  speciesIds: readonly [string, string, string, string],
): ConnectionsGroup {
  return { id, title, tier, insight, speciesIds };
}

/**
 * Curated 4×4 boards. Every species is a real catalog ID, and each board was
 * checked so a species belongs to only one of that day's four groups.
 */
export const CONNECTIONS_PUZZLES: readonly ConnectionsPuzzle[] = [
  {
    id: "first-light",
    title: "First Light",
    groups: [
      group(
        "first-light-flightless",
        "Flightless Birds",
        1,
        "These birds gave up flying for swimming, climbing, or running, so their wings became paddles, stubs, or balance tools.",
        ["kakapo", "emperor-penguin", "southern-cassowary", "king-penguin"],
      ),
      group(
        "first-light-heights",
        "High-Country Specialists",
        2,
        "Thin air and steep ground favor sure feet, dense coats, and bodies built for cold heights.",
        ["snow-leopard", "alpine-ibex", "vicuna", "andean-flamingo"],
      ),
      group(
        "first-light-colors",
        "Named After a Color",
        3,
        "Each common name advertises a signature color, from a red kangaroo to a hyacinth-blue macaw.",
        ["red-kangaroo", "red-crowned-crane", "blue-footed-booby", "hyacinth-macaw"],
      ),
      group(
        "first-light-relicts",
        "Ancient Living Relicts",
        4,
        "Each is a surviving branch of a much older lineage that once had many more relatives.",
        ["tuatara", "coelacanth", "platypus", "welwitschia"],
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
        ["emperor-penguin", "galapagos-penguin", "magellanic-penguin", "humboldt-penguin"],
      ),
      group(
        "water-lines-rivers",
        "River Mammals",
        2,
        "These mammals live in or beside rivers, using water as a highway, pantry, and hiding place.",
        ["giant-river-otter", "capybara", "african-manatee", "pygmy-hippopotamus"],
      ),
      group(
        "water-lines-bills",
        "Famous Oversized Bills",
        3,
        "Their huge bills are the first thing you notice, used for fruit, fish, or a sudden swamp strike.",
        ["toco-toucan", "keel-billed-toucan", "shoebill", "rhinoceros-hornbill"],
      ),
      group(
        "water-lines-island-reptiles",
        "Island Reptiles",
        4,
        "Island life let these reptiles grow bold, from lava-grazing iguanas to giant tortoises and Komodo dragons.",
        ["komodo-dragon", "galapagos-tortoise", "marine-iguana", "tuatara"],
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
        "All four are true bears, even the bamboo-eating giant panda that people once mixed up with raccoons.",
        ["polar-bear", "grizzly-bear", "spectacled-bear", "giant-panda"],
      ),
      group(
        "record-holders-eagles",
        "Eagles",
        2,
        "These eagles hunt with huge talons, from salmon rivers to rainforest canopy and remote sea cliffs.",
        ["bald-eagle", "harpy-eagle", "philippine-eagle", "stellers-sea-eagle"],
      ),
      group(
        "record-holders-marsupials",
        "Marsupials",
        3,
        "Marsupials raise tiny newborns in a pouch, a body plan that thrived in Australia and nearby islands.",
        ["red-kangaroo", "koala", "quokka", "tasmanian-devil"],
      ),
      group(
        "record-holders-superlatives",
        "World Record Holders",
        4,
        "Each holds a living record: largest animal, largest fish, largest turtle, and one of the largest trees.",
        ["blue-whale", "whale-shark", "leatherback-sea-turtle", "giant-sequoia"],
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
        ["alpine-ibex", "markhor", "argali", "east-caucasian-tur"],
      ),
      group(
        "sure-feet-parrots",
        "Parrots",
        2,
        "Parrots share hooked bills and clever feet, from macaw flocks to the alpine kea.",
        ["scarlet-macaw", "hyacinth-macaw", "african-grey-parrot", "kea"],
      ),
      group(
        "sure-feet-canids",
        "Wild Dogs and Foxes",
        3,
        "Foxes and the maned wolf are canids: long-legged hunters with keen noses and a dog-like family tree.",
        ["fennec-fox", "corsac-fox", "arctic-fox", "maned-wolf"],
      ),
      group(
        "sure-feet-survivors",
        "Ancient Survivors",
        4,
        "These lineages kept an older body plan while close relatives disappeared from the modern world.",
        ["tuatara", "coelacanth", "olm", "hoatzin"],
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
        ["oilbird", "fennec-fox", "kodkod", "olm"],
      ),
      group(
        "after-dark-islands",
        "Island Endemics",
        2,
        "Each lives only on its home islands, where isolation wrote a very local evolutionary story.",
        ["kagu", "komodo-dragon", "marine-iguana", "hawaiian-goose"],
      ),
      group(
        "after-dark-patterns",
        "Showstopper Patterns",
        3,
        "Bold color patches, eye-spots, and blue feet make these animals easy to recognize at a glance.",
        ["indian-peafowl", "mandrill", "blue-footed-booby", "satin-bowerbird"],
      ),
      group(
        "after-dark-plants",
        "Remarkable Plants",
        4,
        "These plants survive fire, drought, high wind, or a life as a rainforest parasite with a giant bloom.",
        ["giant-sequoia", "african-baobab", "rafflesia", "puya-raimondii"],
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
        ["polar-bear", "emperor-penguin", "walrus", "weddell-seal"],
      ),
      group(
        "ice-and-open-runners",
        "Open-Country Runners",
        2,
        "Wide plains and dry scrub reward long legs, quick bursts, and a life lived mostly on the ground.",
        ["pronghorn", "darwins-rhea", "greater-roadrunner", "patagonian-mara"],
      ),
      group(
        "ice-and-open-giants",
        "Giants of the Open Ocean",
        3,
        "These ocean giants roam far from shore, feeding on krill, plankton, or the open-water food web.",
        ["blue-whale", "southern-right-whale", "whale-shark", "ocean-sunfish"],
      ),
      group(
        "ice-and-open-comebacks",
        "Comeback Species",
        4,
        "Each was pushed close to disappearing, then pulled back by protection, breeding, and patient care.",
        ["california-condor", "european-bison", "przewalskis-horse", "hawaiian-goose"],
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
        ["kakapo", "southern-cassowary", "humboldt-penguin", "galapagos-penguin"],
      ),
      group(
        "dry-and-far-desert",
        "Desert Survivors",
        2,
        "Desert animals stretch water, shade, and sparse food with pale coats, spines, or clever timing.",
        ["addax", "gemsbok", "thorny-devil", "namaqua-sandgrouse"],
      ),
      group(
        "dry-and-far-colors",
        "Named After a Color",
        3,
        "Red, white, blue, and cardinal red are written right into these common names.",
        ["red-panda", "northern-cardinal", "white-bellied-pangolin", "blue-whale"],
      ),
      group(
        "dry-and-far-travelers",
        "Long-Distance Ocean Travelers",
        4,
        "They cross whole oceans or hemispheres, following food, nesting beaches, or endless wind.",
        ["wandering-albatross", "bar-tailed-godwit", "leatherback-sea-turtle", "southern-right-whale"],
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
        "These large cats hunt by stealth, from snow ridges and tiger grass to jaguar rivers and clouded canopy.",
        ["snow-leopard", "jaguar", "bengal-tiger", "clouded-leopard"],
      ),
      group(
        "family-trees-monkeys",
        "Monkeys",
        2,
        "Monkeys live in troops, using tails, cheek pouches, or highland grass to make a living together.",
        ["proboscis-monkey", "mandrill", "barbary-macaque", "gelada"],
      ),
      group(
        "family-trees-seals",
        "True Seals",
        3,
        "True seals lack ear flaps and wriggle on land, from Antarctic ice to warm reefs and inland lakes.",
        ["weddell-seal", "leopard-seal", "hawaiian-monk-seal", "mediterranean-monk-seal"],
      ),
      group(
        "family-trees-plants",
        "Iconic Plants",
        4,
        "A giant sequoia, a water-storing baobab, a dragon's-blood tree, and a two-leaved desert survivor.",
        ["giant-sequoia", "african-baobab", "socotra-dragon-blood-tree", "welwitschia"],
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
        ["sunda-pangolin", "white-bellied-pangolin", "galapagos-tortoise", "aldabra-giant-tortoise"],
      ),
      group(
        "hidden-armor-waders",
        "Wading Birds",
        2,
        "Long legs and patient steps let these birds hunt or feed in marshes, salt lakes, and gravel rivers.",
        ["shoebill", "andean-flamingo", "red-crowned-crane", "wrybill"],
      ),
      group(
        "hidden-armor-primates",
        "Forest Primates",
        3,
        "These primates climb, tap wood, or troop through forest, each with a very different social life.",
        ["mountain-gorilla", "bornean-orangutan", "ring-tailed-lemur", "aye-aye"],
      ),
      group(
        "hidden-armor-relicts",
        "Living Fossils",
        4,
        "People once thought some of these were gone; all four keep body plans from deep evolutionary time.",
        ["tuatara", "coelacanth", "platypus", "hoatzin"],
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
        "From subantarctic beaches to cold currents and the equator, penguins hunt by swimming, never flying.",
        ["king-penguin", "magellanic-penguin", "humboldt-penguin", "galapagos-penguin"],
      ),
      group(
        "high-and-deep-andes",
        "High Andes Life",
        2,
        "Thin Andean air shapes fine wool, salt-lake flamingos, condor wings, and a bromeliad that blooms once.",
        ["vicuna", "andean-condor", "andean-flamingo", "puya-raimondii"],
      ),
      group(
        "high-and-deep-display",
        "Birds of Display",
        3,
        "Plumes, fans, and decorated bowers turn courtship into a show that people travel far to witness.",
        ["indian-peafowl", "greater-bird-of-paradise", "resplendent-quetzal", "satin-bowerbird"],
      ),
      group(
        "high-and-deep-freshwater",
        "Freshwater Specialists",
        4,
        "Rivers, canals, and one huge inland lake are the whole world for these freshwater animals.",
        ["platypus", "giant-river-otter", "axolotl", "baikal-seal"],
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
        "Open African country is written on elephants, secretarybirds, gemsbok, and water-storing baobabs.",
        ["african-bush-elephant", "secretarybird", "gemsbok", "african-baobab"],
      ),
      group(
        "canopy-and-cold-canopy",
        "Canopy Dwellers",
        2,
        "Harpy eagles, hornbills, orangutans, and clouded leopards all make their living high in the trees.",
        ["harpy-eagle", "rhinoceros-hornbill", "bornean-orangutan", "clouded-leopard"],
      ),
      group(
        "canopy-and-cold-brains",
        "Brainy Birds",
        3,
        "Tool-making, problem-solving, mimicry, and borrowed songs show how flexible a bird brain can be.",
        ["new-caledonian-crow", "kea", "african-grey-parrot", "superb-lyrebird"],
      ),
      group(
        "canopy-and-cold-north",
        "Cold-North Survivors",
        4,
        "White coats, shaggy wool, silent wings, and ice haul-outs are answers to a long polar winter.",
        ["arctic-fox", "muskox", "snowy-owl", "walrus"],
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
        "Kangaroos, koalas, quokkas, and Tasmanian devils all start life tiny and finish growing in a pouch.",
        ["red-kangaroo", "koala", "quokka", "tasmanian-devil"],
      ),
      group(
        "pouches-and-horns-grazers",
        "Horned Open-Country Grazers",
        2,
        "Bison, muskoxen, gemsbok, and saiga wear horns and crop grass or steppe plants in herds.",
        ["american-bison", "muskox", "gemsbok", "saiga-antelope"],
      ),
      group(
        "pouches-and-horns-parrots",
        "Parrots",
        3,
        "Macaws, kea, and the African grey are parrots, sharing hooked bills and famously clever feet.",
        ["scarlet-macaw", "hyacinth-macaw", "kea", "african-grey-parrot"],
      ),
      group(
        "pouches-and-horns-dark",
        "Lives in Darkness",
        4,
        "Deep reefs, flooded caves, night caves, and night forests keep these animals out of ordinary daylight.",
        ["coelacanth", "olm", "oilbird", "spectral-tarsier"],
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
        "Emperors, king penguins, kakapo, and cassowaries all live without useful flight.",
        ["emperor-penguin", "king-penguin", "kakapo", "southern-cassowary"],
      ),
      group(
        "old-and-high-mountains",
        "High-Altitude Mountain Climbers",
        2,
        "Snow leopards, monals, geladas, and markhor are built for thin air, steep rock, and cold ridges.",
        ["snow-leopard", "himalayan-monal", "gelada", "markhor"],
      ),
      group(
        "old-and-high-colors",
        "Named After a Color",
        3,
        "A red kangaroo, a red-crowned crane, a blue-footed booby, and a northern cardinal wear their colors in the name.",
        ["red-kangaroo", "red-crowned-crane", "blue-footed-booby", "northern-cardinal"],
      ),
      group(
        "old-and-high-relicts",
        "Ancient Living Relicts",
        4,
        "Tuatara, coelacanths, platypuses, and welwitschia are leftover branches of much older family trees.",
        ["tuatara", "coelacanth", "platypus", "welwitschia"],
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
        "Pinnipeds haul out to rest, from walrus ice to monk-seal reefs and a freshwater Siberian lake.",
        ["walrus", "weddell-seal", "hawaiian-monk-seal", "baikal-seal"],
      ),
      group(
        "salt-and-scale-cetaceans",
        "Whales and Porpoises",
        2,
        "These cetaceans breathe air but live fully in water, from blue-whale oceans to the tiny vaquita.",
        ["blue-whale", "beluga", "narwhal", "vaquita"],
      ),
      group(
        "salt-and-scale-reptiles",
        "Big Reptiles",
        3,
        "Crocodiles, Komodo dragons, Gila monsters, and giant tortoises are reptiles built on a grand scale.",
        ["saltwater-crocodile", "komodo-dragon", "gila-monster", "galapagos-tortoise"],
      ),
      group(
        "salt-and-scale-seabirds",
        "Ocean Birds",
        4,
        "Puffins, albatrosses, snow petrels, and boobies nest by the sea and feed from salt water.",
        ["atlantic-puffin", "wandering-albatross", "snow-petrel", "blue-footed-booby"],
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
        "Fox ears, pale antelope coats, dew-drinking spines, and a two-leaved plant all solve desert scarcity.",
        ["fennec-fox", "addax", "thorny-devil", "welwitschia"],
      ),
      group(
        "extremes-rainforest",
        "Rainforest Residents",
        2,
        "Okapi stripes, rafflesia blooms, pygmy hippos, and mandrill troops belong to humid tropical forest.",
        ["okapi", "rafflesia", "pygmy-hippopotamus", "mandrill"],
      ),
      group(
        "extremes-soarers",
        "Masters of the Air",
        3,
        "Condors, albatrosses, and eagles ride rising air or ocean wind instead of flapping every mile.",
        ["andean-condor", "california-condor", "wandering-albatross", "bald-eagle"],
      ),
      group(
        "extremes-lifecycles",
        "Unusual Life Cycles",
        4,
        "Egg-laying mammals, sand-buried eggs, forever-young salamanders, and a reptile older than dinosaurs' cousins.",
        ["platypus", "maleo", "axolotl", "tuatara"],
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
        "Three foxes and the long-legged maned wolf share the dog family, even when they hunt alone.",
        ["fennec-fox", "arctic-fox", "corsac-fox", "maned-wolf"],
      ),
      group(
        "names-and-nests-bills",
        "Famous Oversized Bills",
        2,
        "Toucans, hornbills, and the shoebill all carry bills so large they look almost unreal.",
        ["toco-toucan", "keel-billed-toucan", "rhinoceros-hornbill", "shoebill"],
      ),
      group(
        "names-and-nests-islands",
        "Island-Only Birds",
        3,
        "Kakapo, kagu, Hawaiian geese, and Philippine eagles evolved on islands and still live only there.",
        ["kakapo", "kagu", "hawaiian-goose", "philippine-eagle"],
      ),
      group(
        "names-and-nests-comebacks",
        "Comeback Species",
        4,
        "Condors, European bison, wild horses, and a giant stick insect all returned after nearly vanishing.",
        ["california-condor", "european-bison", "przewalskis-horse", "lord-howe-island-stick-insect"],
      ),
    ],
  },
];

export function connectionsPuzzleById(id: string): ConnectionsPuzzle | undefined {
  return CONNECTIONS_PUZZLES.find((puzzle) => puzzle.id === id);
}

export function connectionsPuzzleIndexForDate(date: string): number {
  if (!isIsoDate(date)) {
    throw new Error(`Invalid ISO date: ${date}`);
  }
  const offset = daysBetween(BIOTAP_EPOCH, date);
  const length = CONNECTIONS_PUZZLES.length;
  return ((offset % length) + length) % length;
}

export function connectionsPuzzleForDate(date: string): ConnectionsPuzzle {
  return CONNECTIONS_PUZZLES[connectionsPuzzleIndexForDate(date)]!;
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

  const oneAway = remainingGroups.some((entry) => unique.filter((id) => entry.speciesIds.includes(id)).length === 3);
  return oneAway ? { kind: "one-away" } : { kind: "wrong" };
}

export function remainingSpeciesIds(puzzle: ConnectionsPuzzle, solvedGroupIds: readonly string[]): string[] {
  const solved = new Set(solvedGroupIds);
  return puzzle.groups.filter((entry) => !solved.has(entry.id)).flatMap((entry) => [...entry.speciesIds]);
}

export function formatConnectionsShareText(input: {
  puzzleNumber: number;
  guesses: readonly ConnectionsShareGuess[];
  puzzle: ConnectionsPuzzle;
  solvedCount: number;
  won: boolean;
  origin?: string;
}): string {
  const score = `${input.solvedCount}/4`;
  const rows = input.guesses.map((guess) =>
    guess.speciesIds
      .map((speciesId) => {
        const group = groupForSpecies(input.puzzle, speciesId);
        return group ? TIER_EMOJI[group.tier] : "⬛";
      })
      .join(""),
  );
  const origin = (input.origin ?? "https://biotap-zeta.vercel.app").replace(/\/$/, "");
  return [`BioTap Connections #${input.puzzleNumber} · ${score}`, ...rows, `${origin}/connections`].join("\n");
}

export function connectionsShareEmoji(tier: ConnectionsTier): string {
  return TIER_EMOJI[tier];
}

export function connectionsModeScore(solvedCount: number, won: boolean): number {
  if (won) return 4;
  return Math.max(0, Math.min(4, Math.round(solvedCount)));
}
