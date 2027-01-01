import { SPECIES_BY_ID, SPECIES_CATALOG } from "@/data/species";
import { SPECIMEN_MODELS } from "@/data/specimenModels";
import { cousinsTaxonomyIssues } from "@/domain/cousinsTaxonomy";
import { hashString, mulberry32, puzzleNumberForDate, todayIso } from "@/domain/daily";
import { publishedCousinsPairIds } from "@/domain/publishedSchedule";
import { LIVE_SCHEDULE_START, selectScheduledCousinsPairIds } from "@/domain/speciesSchedule";
import { COUSINS_EXTRA_PAIRS } from "@/domain/cousinsExtraPairs";

export type CousinsAnswer = "cousins" | "twins";

export type CousinsPair = {
  id: string;
  leftId: string;
  rightId: string;
  answer: CousinsAnswer;
  hook: string;
  sharedTrait: string;
  revealStory: string;
  divergenceNote: string;
};

export type CousinsGuess = {
  pairId: string;
  choice: CousinsAnswer;
  correct: boolean;
};

export type CousinsRun = {
  date: string;
  puzzleNumber: number;
  mode: "daily" | "practice";
  pairIds: string[];
  guesses: CousinsGuess[];
  score: number;
  completedAt: string;
};

export const COUSINS_STORAGE_KEY = "biotap:v1:cousinsRuns";
export const COUSINS_PROGRESS_KEY = "biotap:v1:cousinsProgress";
export const COUSINS_DAILY_SIZE = 5;

export type CousinsProgress = {
  date: string;
  pairIds: string[];
  guesses: CousinsGuess[];
  index: number;
  phase: "play" | "reveal";
  lastChoice: CousinsAnswer | null;
};

/**
 * Curated lookalike face-offs. Every species ships a real interactive .glb.
 * Cousins share a close family lineage; twins independently evolved a similar body plan.
 */
export const COUSINS_PAIRS: CousinsPair[] = [
  {
    id: "emperor-king-penguins",
    leftId: "emperor-penguin",
    rightId: "king-penguin",
    answer: "cousins",
    hook: "Matching tuxedo ocean divers",
    sharedTrait: "Upright black-and-white bodies built for deep cold-water dives",
    revealStory:
      "Emperor and king penguins are sister species in the same penguin family. Their shared ancestor was already a flightless ocean diver, and the two lineages later split between Antarctic ice and subantarctic islands.",
    divergenceNote: "Same genus (Aptenodytes)",
  },
  {
    id: "king-magellanic-penguins",
    leftId: "king-penguin",
    rightId: "magellanic-penguin",
    answer: "cousins",
    hook: "Southern tuxedo diving swimmers",
    sharedTrait: "Flightless diving birds with dense waterproof feathers",
    revealStory:
      "King and Magellanic penguins belong to one penguin family that spread around the Southern Ocean. Different genera, same flightless diving lineage.",
    divergenceNote: "Same family (Spheniscidae)",
  },
  {
    id: "snow-clouded-leopards",
    leftId: "snow-leopard",
    rightId: "clouded-leopard",
    answer: "cousins",
    hook: "Long-tailed stealth hunting cats",
    sharedTrait: "Spotted cat bodies, long balancing tails, and a stalking hunter's build",
    revealStory:
      "Snow leopards and clouded leopards are both cats. They share a feline ancestor, then split into high-mountain and forest hunters with the same stealth toolkit.",
    divergenceNote: "Same family (Felidae)",
  },
  {
    id: "tiger-jaguar",
    leftId: "bengal-tiger",
    rightId: "jaguar",
    answer: "cousins",
    hook: "Powerful forest ambush cats",
    sharedTrait: "Heavy big-cat bodies built to ambush large prey",
    revealStory:
      "Tigers and jaguars are close Panthera cousins. Their shared big-cat ancestor already hunted by stealth, and the two species later took Asia and the Americas.",
    divergenceNote: "Same genus (Panthera)",
  },
  {
    id: "vicuna-guanaco",
    leftId: "vicuna",
    rightId: "guanaco",
    answer: "cousins",
    hook: "High-Andes wild camel lookalikes",
    sharedTrait: "Slender long-necked grazers with padded feet for mountain ground",
    revealStory:
      "Vicuñas and guanacos are wild South American camel-family grazers from one mountain lineage. They still share the same family look after splitting into high-puna and wider Andean ranges.",
    divergenceNote: "Same family (Camelidae)",
  },
  {
    id: "guanaco-bactrian-camel",
    leftId: "guanaco",
    rightId: "wild-bactrian-camel",
    answer: "cousins",
    hook: "Desert and mountain camel cousins",
    sharedTrait: "Long-necked camel bodies with tough lips and padded feet",
    revealStory:
      "Guanacos and wild Bactrian camels sit on two branches of the camel family. Their shared ancestor already had the camel body plan before Old World and South American lines parted.",
    divergenceNote: "Same family (Camelidae)",
  },
  {
    id: "polar-grizzly-bears",
    leftId: "polar-bear",
    rightId: "grizzly-bear",
    answer: "cousins",
    hook: "Northern giant bear builds",
    sharedTrait: "Massive bear frames, heavy shoulders, and a powerful walking gait",
    revealStory:
      "Polar bears and grizzlies are sister species in the genus Ursus. Polar bears specialized for sea ice after splitting from the brown-bear line.",
    divergenceNote: "Same genus (Ursus)",
  },
  {
    id: "arctic-fennec-foxes",
    leftId: "arctic-fox",
    rightId: "fennec-fox",
    answer: "cousins",
    hook: "Fox faces built for extremes",
    sharedTrait: "Sharp fox muzzles, thick coats, and alert pointed ears",
    revealStory:
      "Arctic foxes and fennec foxes are true fox cousins. One grew a compact cold-weather body; the other grew huge heat-shedding ears, but both kept the Vulpes fox plan.",
    divergenceNote: "Same genus (Vulpes)",
  },
  {
    id: "macaw-african-grey",
    leftId: "scarlet-macaw",
    rightId: "african-grey-parrot",
    answer: "cousins",
    hook: "Bright hook-billed parrot silhouettes",
    sharedTrait: "Curved cracking bills, two-toes-forward, two-back gripping feet, and a climbing parrot stance",
    revealStory:
      "Scarlet macaws and African grey parrots share the parrot family toolkit: a hooked bill, clever feet, and a fruit-and-seed diet inherited from a common parrot ancestor.",
    divergenceNote: "Same family (Psittacidae)",
  },
  {
    id: "toco-keel-toucans",
    leftId: "toco-toucan",
    rightId: "keel-billed-toucan",
    answer: "cousins",
    hook: "Bright rainbow billed fruit eaters",
    sharedTrait: "Huge colorful bills on compact fruit-eating forest birds",
    revealStory:
      "Toco and keel-billed toucans are same-genus cousins. Their oversized bills are a shared toucan trait used to reach fruit and dump heat.",
    divergenceNote: "Same genus (Ramphastos)",
  },
  {
    id: "beluga-narwhal",
    leftId: "beluga",
    rightId: "narwhal",
    answer: "cousins",
    hook: "Arctic pale whale shapes",
    sharedTrait: "Stocky toothed-whale bodies built for ice-covered polar seas",
    revealStory:
      "Belugas and narwhals are the only living members of the narwhal family. They share an Arctic whale ancestor; the narwhal kept the famous tusk, the beluga kept the flexible neck.",
    divergenceNote: "Same family (Monodontidae)",
  },
  {
    id: "kangaroo-quokka",
    leftId: "red-kangaroo",
    rightId: "quokka",
    answer: "cousins",
    hook: "Hopping marsupial body plans",
    sharedTrait: "Powerful hind legs, long tails, and a hopping grazer stance",
    revealStory:
      "Red kangaroos and quokkas are kangaroo-family cousins. Both inherited the hopping pouched-mammal body from a shared Australian kangaroo-family ancestor.",
    divergenceNote: "Same family (Macropodidae)",
  },
  {
    id: "emperor-atlantic-puffin",
    leftId: "emperor-penguin",
    rightId: "atlantic-puffin",
    answer: "twins",
    hook: "Lookalike tuxedo ocean divers",
    sharedTrait: "Black-and-white seabird bodies that fly underwater with stubby wings",
    revealStory:
      "Penguins and puffins look like matching ocean divers, but they come from distant bird orders. Each lineage independently turned wings into underwater flippers for chasing fish.",
    divergenceNote: "Separated by distant bird orders (Sphenisciformes vs Charadriiformes)",
  },
  {
    id: "magellanic-atlantic-puffin",
    leftId: "magellanic-penguin",
    rightId: "atlantic-puffin",
    answer: "twins",
    hook: "Wing propelled cold water divers",
    sharedTrait: "Upright seabirds that chase prey by flapping wings underwater",
    revealStory:
      "Magellanic penguins and Atlantic puffins solved cold-water fishing with the same wing-propelled dive. Penguins lost flight entirely; puffins still fly in air, from a different seabird branch.",
    divergenceNote: "Separated by distant bird orders (Sphenisciformes vs Charadriiformes)",
  },
  {
    id: "devil-wolverine",
    leftId: "tasmanian-devil",
    rightId: "wolverine",
    answer: "twins",
    hook: "Stocky bone crushing wild scavengers",
    sharedTrait: "Low, muscular scavenger builds with heavy jaws",
    revealStory:
      "Tasmanian devils are pouched mammals; wolverines are live-bearing weasel relatives. Both independently evolved a compact bone-crushing scavenger body for cold, harsh country.",
    divergenceNote: "Pouched vs live-bearing mammal lineages",
  },
  {
    id: "red-giant-pandas",
    leftId: "red-panda",
    rightId: "giant-panda",
    answer: "twins",
    hook: "Bamboo masked mountain tree climbers",
    sharedTrait: "Rounded faces, climbing paws, and a bamboo-heavy mountain diet",
    revealStory:
      "Red pandas and giant pandas share a name and a bamboo habit, but they sit on separate carnivore branches. Each evolved a wrist-bone grip that works like a thumb and a plant-heavy diet on its own.",
    divergenceNote: "Separate families (Ailuridae vs Ursidae)",
  },
  {
    id: "capybara-pygmy-hippo",
    leftId: "capybara",
    rightId: "pygmy-hippopotamus",
    answer: "twins",
    hook: "Barrel bodied riverside plant grazers",
    sharedTrait: "Low, round plant-eaters that spend hours in or beside water",
    revealStory:
      "Capybaras are giant rodents; pygmy hippos are even-toed hoofed mammals. Both independently settled on a barrel body, high-set eyes, and a riverbank grazing life.",
    divergenceNote: "Rodent vs hoofed-mammal orders",
  },
  {
    id: "komodo-saltwater-croc",
    leftId: "komodo-dragon",
    rightId: "saltwater-crocodile",
    answer: "twins",
    hook: "Armored ambush reptile builds",
    sharedTrait: "Low armored bodies, long tails, and a sit-and-wait predator stance",
    revealStory:
      "Komodo dragons are monitor lizards; saltwater crocodiles are crocodile-line reptiles. Their armored ambush look is a shared reptile solution reached on separate branches of the reptile tree.",
    divergenceNote: "Lizard vs crocodile-line orders",
  },
  {
    id: "koala-giant-panda",
    leftId: "koala",
    rightId: "giant-panda",
    answer: "twins",
    hook: "Round faced tree top chewers",
    sharedTrait: "Stout climbing bodies and a life spent chewing tough leaves or bamboo",
    revealStory:
      "Koalas are pouched mammals; giant pandas are bears. Each independently evolved a slow, round-bodied climber that lives on a tough plant diet other mammals mostly skip.",
    divergenceNote: "Pouched mammal vs bear lineage",
  },
  {
    id: "albatross-bald-eagle",
    leftId: "wandering-albatross",
    rightId: "bald-eagle",
    answer: "twins",
    hook: "Broad winged open sky hunters",
    sharedTrait: "Huge soaring wings and a hooked bill for taking prey",
    revealStory:
      "Albatrosses and eagles both ride wind on long wings, but they belong to distant bird orders. The soaring hunter silhouette evolved separately over ocean and continent.",
    divergenceNote: "Separated by distant bird orders (Procellariiformes vs Accipitriformes)",
  },
  {
    id: "snowy-owl-harpy-eagle",
    leftId: "snowy-owl",
    rightId: "harpy-eagle",
    answer: "twins",
    hook: "Hook beaked silent aerial hunters",
    sharedTrait: "Forward-facing hunter faces, hooked bills, and powerful grasping feet",
    revealStory:
      "Owls and eagles both became aerial hunters with hooked bills and grasping claws, yet they sit in different bird orders. The hunter toolkit was assembled twice.",
    divergenceNote: "Separated by distant bird orders (Strigiformes vs Accipitriformes)",
  },
  {
    id: "roadrunner-cassowary",
    leftId: "greater-roadrunner",
    rightId: "southern-cassowary",
    answer: "twins",
    hook: "Long legged ground running birds",
    sharedTrait: "Strong running legs and a life spent hunting or foraging on foot",
    revealStory:
      "Roadrunners are cuckoo relatives; cassowaries are giant flightless running birds. Both independently became long-legged ground birds instead of everyday fliers.",
    divergenceNote: "Separated by distant bird orders (Cuculiformes vs Casuariiformes)",
  },
  {
    id: "platypus-river-otter",
    leftId: "platypus",
    rightId: "giant-river-otter",
    answer: "twins",
    hook: "Streamlined freshwater river hunters",
    sharedTrait: "Dense fur, a swimming body, and a life spent hunting in rivers",
    revealStory:
      "Platypuses are egg-laying mammals; giant river otters are live-bearing weasel relatives. Both independently became sleek freshwater hunters with waterproof coats.",
    divergenceNote: "Egg-laying vs live-bearing mammal lineages",
  },
  {
    id: "leatherback-whale-shark",
    leftId: "leatherback-sea-turtle",
    rightId: "whale-shark",
    answer: "twins",
    hook: "Giant open ocean cruising bodies",
    sharedTrait: "Huge ocean-going bodies built for long migrations across open water",
    revealStory:
      "Leatherbacks are reptiles; whale sharks are fish. Each lineage independently grew into a gentle giant that cruises whole oceans, far from the smaller bodies of their close relatives.",
    divergenceNote: "Reptile vs fish classes",
  },
  ...COUSINS_EXTRA_PAIRS,
];

/** Pair library used by dates on or before the 2027-01-01 freeze. */
export const LEGACY_COUSINS_PAIR_IDS = new Set(
  COUSINS_PAIRS.filter((pair) => !COUSINS_EXTRA_PAIRS.some((extra) => extra.id === pair.id)).map((pair) => pair.id),
);

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function cousinsPairById(id: string): CousinsPair | undefined {
  return COUSINS_PAIRS.find((pair) => pair.id === id);
}

export function cousinsCatalogIssues(): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  let cousins = 0;
  let twins = 0;

  if (COUSINS_PAIRS.length < 20) {
    issues.push(`catalog has ${COUSINS_PAIRS.length} pairs, need at least 20`);
  }

  for (const pair of COUSINS_PAIRS) {
    if (ids.has(pair.id)) issues.push(`duplicate pair id ${pair.id}`);
    ids.add(pair.id);
    if (pair.leftId === pair.rightId) issues.push(`${pair.id} pairs a species with itself`);
    if (pair.answer === "cousins") cousins += 1;
    else if (pair.answer === "twins") twins += 1;
    else issues.push(`${pair.id} has invalid answer`);

    const hookWords = wordCount(pair.hook);
    if (hookWords < 4 || hookWords > 6) {
      issues.push(`${pair.id} hook has ${hookWords} words`);
    }
    if (!pair.sharedTrait.trim()) issues.push(`${pair.id} missing sharedTrait`);
    if (!pair.revealStory.trim()) issues.push(`${pair.id} missing revealStory`);
    if (!pair.divergenceNote.trim()) issues.push(`${pair.id} missing divergenceNote`);
    if (/\b\d+(\.\d+)?\s*(million|mya|myr)\b/i.test(`${pair.revealStory} ${pair.divergenceNote}`)) {
      issues.push(`${pair.id} contains a fabricated million-year figure`);
    }

    for (const speciesId of [pair.leftId, pair.rightId]) {
      if (!SPECIES_BY_ID[speciesId]) issues.push(`${pair.id} unknown species ${speciesId}`);
      if (!SPECIMEN_MODELS[speciesId]) issues.push(`${pair.id} missing 3D model for ${speciesId}`);
    }
  }

  const total = cousins + twins;
  if (total > 0) {
    const cousinsShare = cousins / total;
    if (cousinsShare < 0.4 || cousinsShare > 0.6) {
      issues.push(`answer balance ${cousins} cousins / ${twins} twins`);
    }
  }

  issues.push(...cousinsTaxonomyIssues(COUSINS_PAIRS));
  return issues;
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

function takeBalancedDaily(rng: () => number, pairs: CousinsPair[] = COUSINS_PAIRS): CousinsPair[] {
  const cousins = shuffle(
    pairs.filter((pair) => pair.answer === "cousins"),
    rng,
  );
  const twins = shuffle(
    pairs.filter((pair) => pair.answer === "twins"),
    rng,
  );
  const cousinsFirst = rng() < 0.5;
  const cousinsCount = cousinsFirst ? 3 : 2;
  const twinsCount = COUSINS_DAILY_SIZE - cousinsCount;
  const picked = [...cousins.slice(0, cousinsCount), ...twins.slice(0, twinsCount)];
  return shuffle(picked, rng);
}

export function buildCousinsDaily(date: string): CousinsPair[] {
  const published = publishedCousinsPairIds(date);
  if (published) {
    const resolved = published.map((id) => cousinsPairById(id)).filter((pair): pair is CousinsPair => Boolean(pair));
    if (resolved.length === COUSINS_DAILY_SIZE) return resolved;
  }
  if (date >= LIVE_SCHEDULE_START) {
    const resolved = selectScheduledCousinsPairIds(SPECIES_CATALOG, date)
      .map((id) => cousinsPairById(id))
      .filter((pair): pair is CousinsPair => Boolean(pair));
    if (resolved.length === COUSINS_DAILY_SIZE) return resolved;
  }
  const rng = mulberry32(hashString(`cousins-or-twins:${date}`));
  const pairs =
    date <= "2027-01-01" ? COUSINS_PAIRS.filter((pair) => LEGACY_COUSINS_PAIR_IDS.has(pair.id)) : COUSINS_PAIRS;
  return takeBalancedDaily(rng, pairs);
}

export function buildCousinsPractice(seed: string): CousinsPair[] {
  const rng = mulberry32(hashString(`cousins-or-twins-practice:${seed}`));
  return shuffle(COUSINS_PAIRS, rng);
}

export function cousinsPuzzleNumber(date = todayIso()): number {
  return puzzleNumberForDate(date);
}

export function scoreCousinsGuesses(guesses: CousinsGuess[]): number {
  return guesses.filter((guess) => guess.correct).length;
}

export function cousinsShareEmojiRow(guesses: Array<Pick<CousinsGuess, "correct">>): string {
  return guesses.map((guess) => (guess.correct ? "🟩" : "⬛")).join("");
}

export function formatCousinsShareText(input: {
  puzzleNumber: number;
  score: number;
  maxScore?: number;
  guesses: Array<Pick<CousinsGuess, "correct">>;
  origin?: string;
}): string {
  const maxScore = input.maxScore ?? COUSINS_DAILY_SIZE;
  const origin = (input.origin ?? "https://biotap-zeta.vercel.app").replace(/\/$/, "");
  return [
    `WALLACEA · RELATIVES #${input.puzzleNumber}`,
    `${input.score} / ${maxScore} field calls`,
    cousinsShareEmojiRow(input.guesses),
    "Close family or distant lookalikes",
    `${origin}/cousins`,
  ].join("\n");
}

export function readCousinsRuns(storage: Pick<Storage, "getItem"> | null | undefined): CousinsRun[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(COUSINS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CousinsRun[]) : [];
  } catch {
    return [];
  }
}

export function findCousinsDailyRun(runs: CousinsRun[], date: string): CousinsRun | undefined {
  return runs.find((run) => run.mode === "daily" && run.date === date);
}

export function writeCousinsRun(
  storage: Pick<Storage, "getItem" | "setItem">,
  run: CousinsRun,
): CousinsRun[] {
  const existing = readCousinsRuns(storage);
  if (run.mode === "daily") {
    const prior = findCousinsDailyRun(existing, run.date);
    if (prior) return existing;
  }
  const next = [...existing.filter((row) => !(row.mode === run.mode && row.date === run.date && row.mode === "daily")), run];
  try {
    storage.setItem(COUSINS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private mode and quota errors should not crash a finished face-off.
  }
  return next;
}

export function readCousinsProgress(storage: Pick<Storage, "getItem"> | null | undefined): CousinsProgress | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(COUSINS_PROGRESS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CousinsProgress;
    if (!parsed || typeof parsed.date !== "string" || !Array.isArray(parsed.guesses) || !Array.isArray(parsed.pairIds)) {
      return null;
    }
    return {
      date: parsed.date,
      pairIds: parsed.pairIds,
      guesses: parsed.guesses,
      index: Number(parsed.index) || 0,
      phase: parsed.phase === "reveal" ? "reveal" : "play",
      lastChoice: parsed.lastChoice === "twins" || parsed.lastChoice === "cousins" ? parsed.lastChoice : null,
    };
  } catch {
    return null;
  }
}

export function writeCousinsProgress(
  storage: Pick<Storage, "setItem">,
  progress: CousinsProgress,
): void {
  try {
    storage.setItem(COUSINS_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Private mode and quota errors should not crash an in-progress face-off.
  }
}

export function clearCousinsProgress(storage: Pick<Storage, "removeItem">): void {
  try {
    storage.removeItem(COUSINS_PROGRESS_KEY);
  } catch {
    // Ignore storage failures while leaving a finished face-off.
  }
}
