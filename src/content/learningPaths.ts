import type { PackSlug } from "@/content/practicePacks";
import { isPackSlug } from "@/content/practicePacks";

export type PathTier = "easy" | "medium" | "hard";

export type PathSlug =
  | "reading-the-planets-belts"
  | "continents-keep-different-casts"
  | "islands-life-cut-off-by-sea"
  | "wallaces-line"
  | "gondwanas-leftover-lands"
  | "rain-shadows"
  | "sky-islands-mountain-ladder"
  | "cold-currents-fog-deserts"
  | "convergence"
  | "micro-endemics-refuges";

export type FieldRule = {
  sentence: string;
  cues: [string, string] | [string, string, string];
};

export type PathUnit = {
  slug: "unit-1" | "unit-2" | "unit-3" | "unit-4";
  title: string;
  speciesIds: string[];
  fieldRules: FieldRule[];
};

export type PathCheck = {
  slug: "check";
  title: string;
  speciesIds: string[];
};

export type LearningPath = {
  slug: PathSlug;
  tier: PathTier;
  code: string;
  title: string;
  shortTitle: string;
  outcome: string;
  relatedPack: PackSlug;
  units: [PathUnit, PathUnit, PathUnit, PathUnit];
  check: PathCheck;
  /** Difficulty levers shown in UI copy only. */
  levers: {
    forces: string;
    guidedRounds: boolean;
    prompts: "guided" | "prompts" | "none";
    lessonHints: "free" | "cost" | "hidden";
    checkHints: "cost" | "hidden";
  };
};

export type TierMeta = {
  id: PathTier;
  title: string;
  badge: string;
  blurb: string;
  examHref: string;
};

export const TIER_META: Record<PathTier, TierMeta> = {
  easy: {
    id: "easy",
    title: "Field Foundations",
    badge: "Field Foundations",
    blurb: "One big Earth force at a time. Latitude guides stay on for the first rounds.",
    examHref: "/paths/exam/easy",
  },
  medium: {
    id: "medium",
    title: "Biogeographer",
    badge: "Biogeographer",
    blurb: "Regional forces stack. Prompts early, then you read the land alone.",
    examHref: "/paths/exam/medium",
  },
  hard: {
    id: "hard",
    title: "Field Naturalist",
    badge: "Master Field Naturalist",
    blurb: "Two or more forces. No prompts. Bare-planet exams.",
    examHref: "/paths/exam/hard",
  },
};

export const LEARNING_PATHS: LearningPath[] = [
  {
    slug: "reading-the-planets-belts",
    tier: "easy",
    code: "E1",
    title: "Reading the Planet's Belts",
    shortTitle: "Planet's Belts",
    outcome: "Read Earth's climate belts — wet equator, dry near 30°, ice at the poles, and grass between forest and desert.",
    relatedPack: "earth-forces",
    levers: {
      forces: "one big force",
      guidedRounds: true,
      prompts: "guided",
      lessonHints: "free",
      checkHints: "cost",
    },
    units: [
      {
        slug: "unit-1",
        title: "The green belt at the equator",
        speciesIds: ["african-grey-parrot", "scarlet-macaw", "mandrill", "rhinoceros-hornbill"],
        fieldRules: [
          {
            sentence: "Follow the green belt along the equator to find the rainforests.",
            cues: ["Equator", "Ever-wet forest", "Canopy"],
          },
        ],
      },
      {
        slug: "unit-2",
        title: "The dry belts near 30°",
        speciesIds: [
          "fennec-fox",
          "addax",
          "greater-roadrunner",
          "gila-monster",
          "gemsbok",
          "namaqua-sandgrouse",
          "thorny-devil",
          "red-kangaroo",
        ],
        fieldRules: [
          {
            sentence: "Deserts sit where dry air sinks near 30°, on both sides of the equator.",
            cues: ["Near 30°", "Sinking dry air", "Open sand & scrub"],
          },
        ],
      },
      {
        slug: "unit-3",
        title: "Ice at the ends of the Earth",
        speciesIds: ["polar-bear", "arctic-fox", "muskox", "walrus", "emperor-penguin", "weddell-seal"],
        fieldRules: [
          {
            sentence: "Ice and tundra keep life near the poles — say Arctic or Antarctic, not a single continent label.",
            cues: ["High latitude", "Sea ice & tundra", "Cold coasts"],
          },
        ],
      },
      {
        slug: "unit-4",
        title: "Grass between forest and desert",
        speciesIds: [
          "african-bush-elephant",
          "secretarybird",
          "american-bison",
          "african-baobab",
          "maned-wolf",
          "hyacinth-macaw",
          "giant-anteater",
          "toco-toucan",
        ],
        fieldRules: [
          {
            sentence: "Grasslands and open woodland sit between wet forest and true desert.",
            cues: ["Open country", "Seasonal rain", "Between biomes"],
          },
        ],
      },
    ],
    check: {
      slug: "check",
      title: "Field Check · Planet's Belts",
      speciesIds: [
        "harpy-eagle",
        "thorny-devil",
        "snowy-owl",
        "pronghorn",
        "bongo",
        "jaguar",
        "leopard-seal",
        "northern-cardinal",
      ],
    },
  },
  {
    slug: "continents-keep-different-casts",
    tier: "easy",
    code: "E2",
    title: "Continents Keep Different Casts",
    shortTitle: "Continental Casts",
    outcome: "Different continents keep different animal casts — even when the climate looks similar.",
    relatedPack: "gondwana-relics",
    levers: {
      forces: "one big force",
      guidedRounds: true,
      prompts: "guided",
      lessonHints: "free",
      checkHints: "cost",
    },
    units: [
      {
        slug: "unit-1",
        title: "Signature animals",
        speciesIds: ["red-kangaroo", "koala", "african-bush-elephant", "jaguar"],
        fieldRules: [
          {
            sentence: "Each continent keeps signature animals you will not find on the others.",
            cues: ["Continental cast", "Look for the landmass", "Climate alone is not enough"],
          },
        ],
      },
      {
        slug: "unit-2",
        title: "North vs south Asia, and North America",
        speciesIds: ["bengal-tiger", "indian-peafowl", "snow-leopard", "giant-panda", "american-bison", "bald-eagle"],
        fieldRules: [
          {
            sentence: "Asia's warm south and cold high country, and North America's open plains, each keep their own casts.",
            cues: ["South Asia", "High Asia", "North America"],
          },
        ],
      },
      {
        slug: "unit-3",
        title: "Australia and Madagascar: the odd ones out",
        speciesIds: ["platypus", "tasmanian-devil", "ring-tailed-lemur", "fossa", "aye-aye"],
        fieldRules: [
          {
            sentence: "Australia and Madagascar drifted alone long enough to keep odd, one-of-a-kind lineages.",
            cues: ["Long isolation", "Odd lineages", "Island continents"],
          },
        ],
      },
      {
        slug: "unit-4",
        title: "Three rainforests, three casts",
        speciesIds: [
          "african-grey-parrot",
          "okapi",
          "capybara",
          "giant-river-otter",
          "bornean-orangutan",
          "rhinoceros-hornbill",
          "southern-cassowary",
          "greater-bird-of-paradise",
        ],
        fieldRules: [
          {
            sentence: "Congo, Amazon, and Southeast Asian / New Guinea forests share wet climate — not the same animals.",
            cues: ["Three forests", "Same climate", "Different casts"],
          },
        ],
      },
    ],
    check: {
      slug: "check",
      title: "Field Check · Continental Casts",
      speciesIds: [
        "toco-toucan",
        "mandrill",
        "clouded-leopard",
        "red-panda",
        "himalayan-monal",
        "northern-cardinal",
        "grizzly-bear",
        "satin-bowerbird",
        "superb-lyrebird",
        "european-bison",
      ],
    },
  },
  {
    slug: "islands-life-cut-off-by-sea",
    tier: "easy",
    code: "E3",
    title: "Islands: Life Cut Off by Sea",
    shortTitle: "Islands",
    outcome: "Cut off by sea, islands keep species found nowhere else — Madagascar, Galápagos, New Zealand, and far-flung scraps of land.",
    relatedPack: "island-endemics",
    levers: {
      forces: "one big force",
      guidedRounds: true,
      prompts: "guided",
      lessonHints: "free",
      checkHints: "cost",
    },
    units: [
      {
        slug: "unit-1",
        title: "Madagascar",
        speciesIds: ["ring-tailed-lemur", "fossa", "aye-aye"],
        fieldRules: [
          {
            sentence: "Madagascar's lemurs and hunters live only on that island — nowhere on the African mainland.",
            cues: ["Madagascar only", "Cut off by sea", "Unique cast"],
          },
        ],
      },
      {
        slug: "unit-2",
        title: "Galápagos",
        speciesIds: ["galapagos-tortoise", "marine-iguana", "galapagos-penguin", "blue-footed-booby"],
        fieldRules: [
          {
            sentence: "The Galápagos keep animals shaped by isolation and cool Pacific upwelling.",
            cues: ["Ocean islands", "Cool upwelling", "Endemic cast"],
          },
        ],
      },
      {
        slug: "unit-3",
        title: "New Zealand",
        speciesIds: ["kea", "kakapo", "tuatara", "wrybill"],
        fieldRules: [
          {
            sentence: "New Zealand kept ancient reptiles and flightless birds after long isolation.",
            cues: ["Zealandia", "Flightless birds", "Ancient reptiles"],
          },
        ],
      },
      {
        slug: "unit-4",
        title: "Far-flung islands",
        speciesIds: [
          "kagu",
          "new-caledonian-crow",
          "aldabra-giant-tortoise",
          "socotra-dragon-blood-tree",
          "lord-howe-island-stick-insect",
          "hawaiian-goose",
          "hawaiian-monk-seal",
          "coconut-crab",
          "gran-canaria-giant-lizard",
          "tasmanian-devil",
          "quokka",
        ],
        fieldRules: [
          {
            sentence: "Far-flung islands — from Socotra to Hawaiʻi — each keep a thin, local cast.",
            cues: ["Tiny islands", "Local endemics", "Sea barrier"],
          },
        ],
      },
    ],
    check: {
      slug: "check",
      title: "Field Check · Islands",
      speciesIds: [
        "aye-aye",
        "marine-iguana",
        "tuatara",
        "kagu",
        "aldabra-giant-tortoise",
        "socotra-dragon-blood-tree",
        "lord-howe-island-stick-insect",
        "hawaiian-monk-seal",
      ],
    },
  },
  {
    slug: "wallaces-line",
    tier: "medium",
    code: "M1",
    title: "Wallace's Line: The Strait That Never Dried",
    shortTitle: "Wallace's Line",
    outcome: "A narrow deep strait kept Asian and Australian wildlife apart — Sunda, Wallacea, and Sahul keep different casts.",
    relatedPack: "wallacea-australasia",
    levers: {
      forces: "1–2 regional forces",
      guidedRounds: true,
      prompts: "prompts",
      lessonHints: "cost",
      checkHints: "hidden",
    },
    units: [
      {
        slug: "unit-1",
        title: "Sunda: Asia's side",
        speciesIds: [
          "bornean-orangutan",
          "proboscis-monkey",
          "rhinoceros-hornbill",
          "rafflesia",
          "sunda-pangolin",
          "clouded-leopard",
        ],
        fieldRules: [
          {
            sentence: "West of the deep trench, Sundaland keeps Asian forest animals.",
            cues: ["Sunda shelf", "Asian cast", "West of the line"],
          },
        ],
      },
      {
        slug: "unit-2",
        title: "Wallacea: the in-between islands",
        speciesIds: ["komodo-dragon", "babirusa", "spectral-tarsier", "maleo", "lowland-anoa"],
        fieldRules: [
          {
            sentence: "Between the lines, Wallacea's islands mix Asian and Australian lineages.",
            cues: ["In-between islands", "Mixed cast", "Deep water"],
          },
        ],
      },
      {
        slug: "unit-3",
        title: "Sahul: Australia's side",
        speciesIds: [
          "greater-bird-of-paradise",
          "southern-cassowary",
          "red-kangaroo",
          "koala",
          "platypus",
          "tasmanian-devil",
        ],
        fieldRules: [
          {
            sentence: "East of the line, Sahul keeps Australia and New Guinea's marsupials and birds of paradise.",
            cues: ["Sahul", "Australian cast", "East of the line"],
          },
        ],
      },
      {
        slug: "unit-4",
        title: "Beyond the line: islands reached by sea",
        speciesIds: ["philippine-eagle", "fiji-crested-iguana", "saltwater-crocodile"],
        fieldRules: [
          {
            sentence:
              "Some island animals arrived by sea dispersal — Fiji's iguana crossed water; the Philippine eagle lives on isolated island forest, not the Sunda shelf.",
            cues: ["Sea dispersal", "Isolated islands", "Not deep-trench relics"],
          },
        ],
      },
    ],
    check: {
      slug: "check",
      title: "Field Check · Wallace's Line",
      speciesIds: [
        "proboscis-monkey",
        "sunda-pangolin",
        "maleo",
        "lowland-anoa",
        "babirusa",
        "superb-lyrebird",
        "satin-bowerbird",
        "quokka",
      ],
    },
  },
  {
    slug: "gondwanas-leftover-lands",
    tier: "medium",
    code: "M2",
    title: "Gondwana's Leftover Lands",
    shortTitle: "Gondwana",
    outcome: "When Gondwana split, leftover southern lands kept lineages that evolved on their own.",
    relatedPack: "gondwana-relics",
    levers: {
      forces: "1–2 regional forces",
      guidedRounds: true,
      prompts: "prompts",
      lessonHints: "cost",
      checkHints: "hidden",
    },
    units: [
      {
        slug: "unit-1",
        title: "Australia breaks away",
        speciesIds: [
          "red-kangaroo",
          "koala",
          "platypus",
          "tasmanian-devil",
          "superb-lyrebird",
          "satin-bowerbird",
        ],
        fieldRules: [
          {
            sentence: "Australia broke away early and kept marsupials and songbirds found nowhere else.",
            cues: ["Early split", "Marsupials", "Australian songbirds"],
          },
        ],
      },
      {
        slug: "unit-2",
        title: "Madagascar adrift",
        speciesIds: ["ring-tailed-lemur", "fossa", "aye-aye"],
        fieldRules: [
          {
            sentence: "Madagascar drifted alone and kept lemurs and hunters found only there.",
            cues: ["Adrift island", "Lemur cast", "No mainland match"],
          },
        ],
      },
      {
        slug: "unit-3",
        title: "Zealandia and New Caledonia",
        speciesIds: ["tuatara", "kakapo", "kea", "wrybill", "kagu", "new-caledonian-crow"],
        fieldRules: [
          {
            sentence: "Zealandia and New Caledonia kept ancient reptiles and forest birds after long isolation.",
            cues: ["Zealandia", "Ancient reptiles", "Island forest birds"],
          },
        ],
      },
      {
        slug: "unit-4",
        title: "Gondwana's fingerprints in South America",
        speciesIds: ["magellanic-woodpecker", "kodkod", "southern-cassowary"],
        fieldRules: [
          {
            sentence:
              "Southern beech forest links old southern lands — Magellanic woodpeckers live in that cool temperate forest. (Cassowaries belong to Sahul; do not treat Canary or Hawaiian endemics as Gondwana relics.)",
            cues: ["Southern beech", "Cool temperate forest", "Southern link"],
          },
        ],
      },
    ],
    check: {
      slug: "check",
      title: "Field Check · Gondwana",
      speciesIds: [
        "platypus",
        "aye-aye",
        "tuatara",
        "kagu",
        "tasmanian-devil",
        "kodkod",
        "ring-tailed-lemur",
        "kakapo",
      ],
    },
  },
  {
    slug: "rain-shadows",
    tier: "medium",
    code: "M3",
    title: "Rain Shadows: Why One Side Is Dry",
    shortTitle: "Rain Shadows",
    outcome: "Mountains wring rain from air — the wet slope stays green; the lee side turns dry.",
    relatedPack: "desert-rain-shadow",
    levers: {
      forces: "1–2 regional forces",
      guidedRounds: true,
      prompts: "prompts",
      lessonHints: "cost",
      checkHints: "hidden",
    },
    units: [
      {
        slug: "unit-1",
        title: "Patagonia, east of the Andes",
        speciesIds: ["patagonian-mara", "guanaco", "darwins-rhea"],
        fieldRules: [
          {
            sentence: "East of the Andes, Patagonia turns to arid steppe in the mountain rain shadow.",
            cues: ["East of Andes", "Dry steppe", "Rain shadow"],
          },
        ],
      },
      {
        slug: "unit-2",
        title: "North America's dry interior",
        speciesIds: ["pronghorn", "american-bison", "giant-sequoia"],
        fieldRules: [
          {
            sentence: "North America's interior plains and mountain lee sides hold dry-country grazers and giant trees on the wetter slopes.",
            cues: ["Interior plains", "Mountain lee", "Wet slope trees"],
          },
        ],
      },
      {
        slug: "unit-3",
        title: "Central Asia, walled off from the sea",
        speciesIds: [
          "wild-bactrian-camel",
          "saiga-antelope",
          "pallas-cat",
          "przewalskis-horse",
          "corsac-fox",
          "goitered-gazelle",
        ],
        fieldRules: [
          {
            sentence: "Central Asia's cold deserts sit far from the sea, walled by high ranges.",
            cues: ["Cold desert", "Far inland", "Mountain walls"],
          },
        ],
      },
      {
        slug: "unit-4",
        title: "Wet side vs dry side",
        speciesIds: ["welwitschia", "giant-sequoia", "kea", "wrybill"],
        fieldRules: [
          {
            sentence: "Compare wet slopes and fog coasts with the dry lee — the same mountain system can hold both.",
            cues: ["Wet slope", "Dry lee", "Fog coast"],
          },
        ],
      },
    ],
    check: {
      slug: "check",
      title: "Field Check · Rain Shadows",
      speciesIds: [
        "patagonian-mara",
        "darwins-rhea",
        "pronghorn",
        "saiga-antelope",
        "corsac-fox",
        "wild-bactrian-camel",
        "welwitschia",
        "guanaco",
      ],
    },
  },
  {
    slug: "sky-islands-mountain-ladder",
    tier: "medium",
    code: "M4",
    title: "Sky Islands & the Mountain Ladder",
    shortTitle: "Sky Islands",
    outcome: "Climb a mountain and biomes stack like a ladder — peaks hold cold-adapted life even near the equator.",
    relatedPack: "alpine-polar",
    levers: {
      forces: "1–2 regional forces",
      guidedRounds: true,
      prompts: "prompts",
      lessonHints: "cost",
      checkHints: "hidden",
    },
    units: [
      {
        slug: "unit-1",
        title: "Eurasia's high ranges",
        speciesIds: ["alpine-ibex", "snow-leopard", "argali", "markhor", "east-caucasian-tur", "barbary-macaque"],
        fieldRules: [
          {
            sentence: "Eurasia's high ranges keep cliff goats, snow leopards, and cold-ridge specialists.",
            cues: ["High ranges", "Cliff & snow", "Alpine ladder"],
          },
        ],
      },
      {
        slug: "unit-2",
        title: "The Andes ladder",
        speciesIds: [
          "andean-condor",
          "vicuna",
          "andean-flamingo",
          "puya-raimondii",
          "spectacled-bear",
          "andean-cock-of-the-rock",
          "huemul",
        ],
        fieldRules: [
          {
            sentence: "The Andes stack grassland, cloud forest, and high lakes — each rung has its own cast.",
            cues: ["Andes ladder", "High lakes", "Cloud forest"],
          },
        ],
      },
      {
        slug: "unit-3",
        title: "Tropical sky islands",
        speciesIds: [
          "gelada",
          "mountain-gorilla",
          "himalayan-monal",
          "red-panda",
          "giant-panda",
          "resplendent-quetzal",
        ],
        fieldRules: [
          {
            sentence: "Near the equator, high peaks act like sky islands of cool forest and alpine meadow.",
            cues: ["Tropical peaks", "Cool forest", "Sky island"],
          },
        ],
      },
      {
        slug: "unit-4",
        title: "The wet slope",
        speciesIds: [
          "andean-cock-of-the-rock",
          "spectacled-bear",
          "resplendent-quetzal",
          "giant-sequoia",
          "kodkod",
          "magellanic-woodpecker",
        ],
        fieldRules: [
          {
            sentence: "Wet mountain slopes hold cloud-forest birds, bears, and giant trees.",
            cues: ["Wet slope", "Cloud forest", "Giant trees"],
          },
        ],
      },
    ],
    check: {
      slug: "check",
      title: "Field Check · Sky Islands",
      speciesIds: [
        "vicuna",
        "andean-flamingo",
        "gelada",
        "markhor",
        "east-caucasian-tur",
        "red-panda",
        "huemul",
        "puya-raimondii",
        "snow-leopard",
        "alpine-ibex",
      ],
    },
  },
  {
    slug: "cold-currents-fog-deserts",
    tier: "hard",
    code: "H1",
    title: "Cold Currents & Fog Deserts",
    shortTitle: "Cold Currents",
    outcome: "Cold ocean currents cool tropical coasts, feed rich seas, and water fog deserts.",
    relatedPack: "earth-forces",
    levers: {
      forces: "2+ forces",
      guidedRounds: false,
      prompts: "none",
      lessonHints: "hidden",
      checkHints: "hidden",
    },
    units: [
      {
        slug: "unit-1",
        title: "The Humboldt Current",
        speciesIds: ["humboldt-penguin", "galapagos-penguin", "marine-iguana"],
        fieldRules: [
          {
            sentence: "The Humboldt Current cools the equatorial Pacific coast and feeds penguins and marine iguanas.",
            cues: ["Cold current", "Equatorial coast", "Upwelling food"],
          },
        ],
      },
      {
        slug: "unit-2",
        title: "The Benguela Current and the Namib",
        speciesIds: ["welwitschia", "namaqua-sandgrouse", "gemsbok"],
        fieldRules: [
          {
            sentence: "The Benguela Current cools southwest Africa and waters the Namib fog desert.",
            cues: ["Benguela", "Fog desert", "Coastal arid"],
          },
        ],
      },
      {
        slug: "unit-3",
        title: "Cold water in the southwest Atlantic and Southern Ocean",
        speciesIds: ["magellanic-penguin", "southern-right-whale", "king-penguin"],
        fieldRules: [
          {
            sentence: "Cool temperate and Southern Ocean waters feed penguins and right whales across a broad cold belt.",
            cues: ["Cool seas", "Southern Ocean", "Cold-water feeders"],
          },
        ],
      },
      {
        slug: "unit-4",
        title: "Cold, rich coasts elsewhere",
        speciesIds: ["atlantic-puffin", "stellers-sea-eagle", "wandering-albatross", "vaquita"],
        fieldRules: [
          {
            sentence:
              "Rich cold coasts elsewhere hold puffins and sea eagles; the vaquita lives only in the nutrient-rich northern Gulf of California — not a classic eastern-boundary current.",
            cues: ["Rich coasts", "Northern gulf", "Cold-water birds"],
          },
        ],
      },
    ],
    check: {
      slug: "check",
      title: "Field Check · Cold Currents",
      speciesIds: [
        "humboldt-penguin",
        "galapagos-penguin",
        "welwitschia",
        "magellanic-penguin",
        "atlantic-puffin",
        "stellers-sea-eagle",
        "marine-iguana",
        "southern-right-whale",
      ],
    },
  },
  {
    slug: "convergence",
    tier: "hard",
    code: "H2",
    title: "Same Problem, Same Solution: Convergence",
    shortTitle: "Convergence",
    outcome: "Unrelated animals facing the same landscape often evolve similar solutions — lookalikes across continents.",
    relatedPack: "gondwana-relics",
    levers: {
      forces: "2+ forces",
      guidedRounds: false,
      prompts: "none",
      lessonHints: "hidden",
      checkHints: "hidden",
    },
    units: [
      {
        slug: "unit-1",
        title: "Ratites: one southern ancestry",
        speciesIds: ["southern-cassowary", "red-kangaroo", "koala"],
        fieldRules: [
          {
            sentence: "Southern lands kept large flightless birds and marsupials that fill open-country roles.",
            cues: ["Southern ancestry", "Open-country roles", "Flightless & marsupial"],
          },
        ],
      },
      {
        slug: "unit-2",
        title: "Marsupial copies",
        speciesIds: ["ring-tailed-lemur", "fossa", "quokka", "tasmanian-devil"],
        fieldRules: [
          {
            sentence: "Isolated islands and continents evolved hunters and browsers that echo mainland roles.",
            cues: ["Role echo", "Isolated cast", "Hunter & browser"],
          },
        ],
      },
      {
        slug: "unit-3",
        title: "Ant-eaters on three continents",
        speciesIds: ["giant-anteater", "white-bellied-pangolin", "sunda-pangolin"],
        fieldRules: [
          {
            sentence: "Ant and termite specialists evolved on separate continents with the same long-snout solution.",
            cues: ["Ant specialists", "Three continents", "Same tool kit"],
          },
        ],
      },
      {
        slug: "unit-4",
        title: "Lookalikes and role swaps",
        speciesIds: [
          "atlantic-puffin",
          "magellanic-penguin",
          "humboldt-penguin",
          "thorny-devil",
          "gila-monster",
          "aye-aye",
          "magellanic-woodpecker",
          "kakapo",
          "kagu",
          "darwins-rhea",
          "maned-wolf",
        ],
        fieldRules: [
          {
            sentence: "Compare lookalikes and role swaps — desert lizards, diving seabirds, and forest oddities that solve the same problems.",
            cues: ["Lookalikes", "Role swaps", "Same problem"],
          },
        ],
      },
    ],
    check: {
      slug: "check",
      title: "Field Check · Convergence",
      speciesIds: [
        "southern-cassowary",
        "koala",
        "fossa",
        "white-bellied-pangolin",
        "giant-anteater",
        "atlantic-puffin",
        "humboldt-penguin",
        "aye-aye",
        "gila-monster",
        "maned-wolf",
      ],
    },
  },
  {
    slug: "micro-endemics-refuges",
    tier: "hard",
    code: "H3",
    title: "Micro-Endemics, Refuges & the Field Notebook",
    shortTitle: "Refuges",
    outcome: "Tiny ranges, stacked forces, and seasonal travelers demand a careful field notebook.",
    relatedPack: "island-endemics",
    levers: {
      forces: "2+ forces",
      guidedRounds: false,
      prompts: "none",
      lessonHints: "hidden",
      checkHints: "hidden",
    },
    units: [
      {
        slug: "unit-1",
        title: "When two forces stack",
        speciesIds: ["galapagos-penguin", "marine-iguana", "welwitschia", "socotra-dragon-blood-tree"],
        fieldRules: [
          {
            sentence: "When isolation and a cold current or fog desert stack, ranges shrink to a few coasts or islands.",
            cues: ["Stacked forces", "Tiny range", "Coast & island"],
          },
        ],
      },
      {
        slug: "unit-2",
        title: "Isolation plus terrain",
        speciesIds: ["komodo-dragon", "kea", "andean-flamingo", "puya-raimondii", "mountain-gorilla"],
        fieldRules: [
          {
            sentence: "Islands plus mountains or high lakes pin species to narrow terrain bands.",
            cues: ["Island + terrain", "High lakes", "Narrow band"],
          },
        ],
      },
      {
        slug: "unit-3",
        title: "Refuges: where species held on",
        speciesIds: [
          "axolotl",
          "olm",
          "baikal-seal",
          "vaquita",
          "lord-howe-island-stick-insect",
          "giant-sequoia",
          "okapi",
          "pygmy-hippopotamus",
          "giant-panda",
          "tasmanian-devil",
          "antarctic-hair-grass",
          "philippine-eagle",
        ],
        fieldRules: [
          {
            sentence: "Refuges — remnant lakes, caves, islands, and forest pockets — are where narrow endemics held on.",
            cues: ["Remnant refuge", "Tiny pocket", "Held on"],
          },
        ],
      },
      {
        slug: "unit-4",
        title: "Life on the move",
        speciesIds: [
          "bar-tailed-godwit",
          "southern-right-whale",
          "blue-whale",
          "saiga-antelope",
          "red-crowned-crane",
          "huemul",
          "wandering-albatross",
        ],
        fieldRules: [
          {
            sentence:
              "Frame migrants by breeding versus wintering grounds, seasonal elevation shifts, and Southern Ocean roam — not a single pin.",
            cues: ["Breeding vs wintering", "Seasonal elevation", "Ocean roam"],
          },
        ],
      },
    ],
    check: {
      slug: "check",
      title: "Field Check · Refuges",
      speciesIds: [
        "axolotl",
        "olm",
        "vaquita",
        "lord-howe-island-stick-insect",
        "pygmy-hippopotamus",
        "galapagos-penguin",
        "komodo-dragon",
        "bar-tailed-godwit",
        "andean-flamingo",
        "baikal-seal",
      ],
    },
  },
];

export const PATH_SLUGS = LEARNING_PATHS.map((path) => path.slug);

export const PATHS_BY_SLUG: Record<PathSlug, LearningPath> = Object.fromEntries(
  LEARNING_PATHS.map((path) => [path.slug, path]),
) as Record<PathSlug, LearningPath>;

export const PATHS_BY_TIER: Record<PathTier, LearningPath[]> = {
  easy: LEARNING_PATHS.filter((path) => path.tier === "easy"),
  medium: LEARNING_PATHS.filter((path) => path.tier === "medium"),
  hard: LEARNING_PATHS.filter((path) => path.tier === "hard"),
};

export function getPath(slug: string): LearningPath | undefined {
  return PATHS_BY_SLUG[slug as PathSlug];
}

export function isPathSlug(value: string): value is PathSlug {
  return PATH_SLUGS.includes(value as PathSlug);
}

export function isPathTier(value: string): value is PathTier {
  return value === "easy" || value === "medium" || value === "hard";
}

export function getUnit(path: LearningPath, unitSlug: string): PathUnit | PathCheck | undefined {
  if (unitSlug === "check") return path.check;
  return path.units.find((unit) => unit.slug === unitSlug);
}

export function allPathSpeciesIds(): string[] {
  const ids = new Set<string>();
  for (const path of LEARNING_PATHS) {
    for (const unit of path.units) {
      for (const id of unit.speciesIds) ids.add(id);
    }
    for (const id of path.check.speciesIds) ids.add(id);
  }
  return [...ids];
}

export function relatedPackIsValid(path: LearningPath): boolean {
  return isPackSlug(path.relatedPack);
}
