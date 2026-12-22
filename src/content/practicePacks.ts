export type PackSlug =
  | "island-endemics"
  | "wallacea-australasia"
  | "alpine-polar"
  | "rainforest-canopy"
  | "desert-rain-shadow"
  | "birdsong-masters"
  | "earth-forces"
  | "migration-flyways"
  | "gondwana-relics";

export type BarePlanetRule = 1 | 2 | 3;

export type PackIconId = "island" | "line" | "peak" | "canopy" | "dune" | "song" | "forces" | "flyway" | "relic";

export type PracticePack = {
  slug: PackSlug;
  title: string;
  eyebrow: string;
  tagline: string;
  lesson: string;
  rule: BarePlanetRule;
  audioFirst: boolean;
  accent: "emerald" | "brass" | "ice";
  icon: PackIconId;
};

export const PRACTICE_PACKS: PracticePack[] = [
  {
    slug: "island-endemics",
    title: "Island Endemics",
    eyebrow: "PACK 01 · ISLANDS",
    tagline: "Madagascar, Galápagos, New Zealand, Socotra, Seychelles",
    lesson: "Cut off by sea, islands keep species found nowhere else.",
    rule: 3,
    audioFirst: false,
    accent: "emerald",
    icon: "island",
  },
  {
    slug: "wallacea-australasia",
    title: "Wallace's Line & Australasia",
    eyebrow: "PACK 02 · WALLACEA",
    tagline: "Deep-water trenches split Asian and Australian wildlife",
    lesson: "A narrow strait can be an ancient border no land animal crossed.",
    rule: 3,
    audioFirst: false,
    accent: "brass",
    icon: "line",
  },
  {
    slug: "alpine-polar",
    title: "Alpine & Polar Refugia",
    eyebrow: "PACK 03 · COLD",
    tagline: "High peaks, tundra, and sea ice",
    lesson: "Cold lives in two places: near the poles, and high up mountains near the equator.",
    rule: 1,
    audioFirst: false,
    accent: "ice",
    icon: "peak",
  },
  {
    slug: "rainforest-canopy",
    title: "Equatorial Rainforests",
    eyebrow: "PACK 04 · CANOPY",
    tagline: "Amazon, Congo, Sundaland, New Guinea",
    lesson: "Follow the green belt along the equator to find the rainforests.",
    rule: 1,
    audioFirst: false,
    accent: "emerald",
    icon: "canopy",
  },
  {
    slug: "desert-rain-shadow",
    title: "Deserts & Rain Shadows",
    eyebrow: "PACK 05 · DRY BELTS",
    tagline: "Dry belts near 30° and the lee of mountains",
    lesson: "Deserts sit where dry air sinks near 30°, and behind mountain walls.",
    rule: 2,
    audioFirst: false,
    accent: "brass",
    icon: "dune",
  },
  {
    slug: "birdsong-masters",
    title: "Birdsong Masters",
    eyebrow: "PACK 06 · SONG",
    tagline: "Five songs. Listen, then find the singer.",
    lesson: "Learn a bird by ear, then read the land where it sings.",
    rule: 1,
    audioFirst: true,
    accent: "brass",
    icon: "song",
  },
  {
    slug: "earth-forces",
    title: "Earth Forces",
    eyebrow: "PACK 07 · GEOLOGY & CLIMATE",
    tagline: "Cold currents, rain shadows, deep trenches, ancient splits, sky islands",
    lesson: "Life follows Earth's forces: cold currents cool tropical coasts, mountains cast dry shadows, deep seas divide islands, and ancient splits leave living relics.",
    rule: 2,
    audioFirst: false,
    accent: "brass",
    icon: "forces",
  },
  {
    slug: "migration-flyways",
    title: "Great Migrations",
    eyebrow: "PACK 08 · FLYWAYS",
    tagline: "Arctic breeders, ocean wanderers, and non-stop Pacific crossings",
    lesson: "Some animals commute across hemispheres, following seasonal food from polar tundra to distant coasts.",
    rule: 1,
    audioFirst: false,
    accent: "ice",
    icon: "flyway",
  },
  {
    slug: "gondwana-relics",
    title: "Gondwana Relics",
    eyebrow: "PACK 09 · ANCIENT SOUTH",
    tagline: "Madagascar, Australia, New Zealand, and other southern isolates",
    lesson: "When Gondwana split, leftover lands kept lineages that evolved on their own.",
    rule: 3,
    audioFirst: false,
    accent: "brass",
    icon: "relic",
  },
];

export const PACK_SLUGS = PRACTICE_PACKS.map((pack) => pack.slug);

export function getPack(slug: string): PracticePack | undefined {
  return PRACTICE_PACKS.find((pack) => pack.slug === slug);
}

export function isPackSlug(value: string): value is PackSlug {
  return PACK_SLUGS.includes(value as PackSlug);
}
