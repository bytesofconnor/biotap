import type { PackSlug } from "@/content/practicePacks";
import wave4Biomes from "./wave4-biomes.json";
import wave5Biomes from "./wave5-biomes.json";
import wave6Biomes from "./wave6-biomes.json";
import wave13Biomes from "./wave13-biomes.json";
import wave350Biomes from "./wave350-biomes.json";
import wave750Biomes from "./wave750-biomes.json";

const WAVE4_BIOMES = wave4Biomes as Record<string, string>;
const WAVE5_BIOMES = wave5Biomes as Record<string, string>;
const WAVE6_BIOMES = wave6Biomes as Record<string, string>;
const WAVE13_BIOMES = wave13Biomes as Record<string, string>;
const WAVE350_BIOMES = wave350Biomes as Record<string, string>;
const WAVE750_BIOMES = wave750Biomes as Record<string, string>;

export type WallaceaSide = "sunda" | "wallacea" | "sahul";
export type IslandGroup = "madagascar" | "galapagos" | "new-zealand" | "socotra" | "seychelles" | "other";
export type RainforestBlock = "amazon" | "congo" | "sundaland" | "new-guinea";

export type PackMeta = {
  packs: PackSlug[];
  packDifficulty: 1 | 2 | 3;
  islandGroup?: IslandGroup;
  wallaceaSide?: WallaceaSide;
  rainforestBlock?: RainforestBlock;
};

const BIOME_TO_PACK: Record<string, PackSlug | undefined> = {
  "island-endemic": "island-endemics",
  "wallacea-australasia": "wallacea-australasia",
  "alpine-polar": "alpine-polar",
  "rainforest-canopy": "rainforest-canopy",
  "desert-rain-shadow": "desert-rain-shadow",
};

const OVERRIDES: Record<string, Partial<PackMeta> & { packs?: PackSlug[] }> = {
  "emperor-penguin": { packs: ["alpine-polar", "birdsong-masters", "migration-flyways"] },
  "snowy-owl": { packs: ["alpine-polar", "birdsong-masters", "migration-flyways"] },
  "atlantic-puffin": { packs: ["birdsong-masters", "migration-flyways"] },
  "bald-eagle": { packs: ["birdsong-masters"] },
  "northern-cardinal": { packs: ["birdsong-masters"] },
  "harpy-eagle": { packs: ["rainforest-canopy", "birdsong-masters"], rainforestBlock: "amazon" },
  "resplendent-quetzal": { packs: ["rainforest-canopy", "birdsong-masters"], rainforestBlock: "amazon" },
  "scarlet-macaw": { packs: ["rainforest-canopy", "birdsong-masters"], rainforestBlock: "amazon" },
  "toco-toucan": { packs: ["rainforest-canopy", "birdsong-masters"], rainforestBlock: "amazon" },
  "andean-condor": { packs: ["alpine-polar", "birdsong-masters"] },
  secretarybird: { packs: ["birdsong-masters"] },
  shoebill: { packs: ["birdsong-masters"] },
  "indian-peafowl": { packs: ["birdsong-masters"] },
  "rhinoceros-hornbill": {
    packs: ["rainforest-canopy", "wallacea-australasia", "birdsong-masters"],
    wallaceaSide: "sunda",
    rainforestBlock: "sundaland",
  },
  "superb-lyrebird": { packs: ["wallacea-australasia", "birdsong-masters"], wallaceaSide: "sahul" },
  kea: { packs: ["island-endemics", "alpine-polar", "birdsong-masters"], islandGroup: "new-zealand" },
  kakapo: { packs: ["island-endemics", "birdsong-masters"], islandGroup: "new-zealand" },
  "wandering-albatross": { packs: ["birdsong-masters", "migration-flyways"] },
  "blue-footed-booby": { packs: ["island-endemics", "birdsong-masters"], islandGroup: "galapagos" },
  "snow-leopard": { packs: ["alpine-polar"] },
  "polar-bear": { packs: ["alpine-polar"] },
  "arctic-fox": { packs: ["alpine-polar", "migration-flyways"] },
  jaguar: { packs: ["rainforest-canopy"], rainforestBlock: "amazon" },
  "mountain-gorilla": { packs: ["rainforest-canopy"], rainforestBlock: "congo" },
  okapi: { packs: ["rainforest-canopy"], rainforestBlock: "congo" },
  "ring-tailed-lemur": { packs: ["island-endemics"], islandGroup: "madagascar" },
  "bornean-orangutan": {
    packs: ["rainforest-canopy", "wallacea-australasia"],
    wallaceaSide: "sunda",
    rainforestBlock: "sundaland",
  },
  "red-kangaroo": { packs: ["wallacea-australasia"], wallaceaSide: "sahul" },
  platypus: { packs: ["wallacea-australasia"], wallaceaSide: "sahul" },
  "tasmanian-devil": { packs: ["wallacea-australasia", "island-endemics"], wallaceaSide: "sahul" },
  koala: { packs: ["wallacea-australasia"], wallaceaSide: "sahul" },
  "komodo-dragon": { packs: ["island-endemics", "wallacea-australasia"], wallaceaSide: "wallacea" },
  "galapagos-tortoise": { packs: ["island-endemics"], islandGroup: "galapagos" },
  "marine-iguana": { packs: ["island-endemics"], islandGroup: "galapagos" },
  tuatara: { packs: ["island-endemics"], islandGroup: "new-zealand" },
  welwitschia: { packs: ["desert-rain-shadow"] },
  "african-baobab": { packs: ["desert-rain-shadow"] },
  rafflesia: {
    packs: ["rainforest-canopy", "wallacea-australasia"],
    wallaceaSide: "sunda",
    rainforestBlock: "sundaland",
  },
  "california-condor": { packs: ["alpine-polar", "birdsong-masters"] },
  hoatzin: { packs: ["rainforest-canopy", "birdsong-masters"], rainforestBlock: "amazon" },
  "keel-billed-toucan": { packs: ["rainforest-canopy", "birdsong-masters"], rainforestBlock: "amazon" },
  "andean-cock-of-the-rock": { packs: ["rainforest-canopy", "alpine-polar", "birdsong-masters"], rainforestBlock: "amazon" },
  "greater-bird-of-paradise": {
    packs: ["rainforest-canopy", "wallacea-australasia", "birdsong-masters"],
    wallaceaSide: "sahul",
    rainforestBlock: "new-guinea",
  },
  "philippine-eagle": { packs: ["rainforest-canopy", "birdsong-masters"], rainforestBlock: "sundaland" },
  "himalayan-monal": { packs: ["alpine-polar", "birdsong-masters"] },
  kagu: { packs: ["island-endemics", "birdsong-masters"], islandGroup: "other" },
  "new-caledonian-crow": { packs: ["island-endemics", "birdsong-masters"], islandGroup: "other" },
  "snow-petrel": { packs: ["alpine-polar", "birdsong-masters", "migration-flyways"] },
  pronghorn: { packs: ["desert-rain-shadow"] },
  "fennec-fox": { packs: ["desert-rain-shadow"] },
  addax: { packs: ["desert-rain-shadow"] },
  "wild-bactrian-camel": { packs: ["desert-rain-shadow"] },
  "alpine-ibex": { packs: ["alpine-polar"] },
  "giant-river-otter": { packs: ["rainforest-canopy"], rainforestBlock: "amazon" },
  vicuna: { packs: ["alpine-polar"] },
  "spectacled-bear": { packs: ["rainforest-canopy", "alpine-polar"], rainforestBlock: "amazon" },
  fossa: { packs: ["island-endemics"], islandGroup: "madagascar" },
  "aye-aye": { packs: ["island-endemics"], islandGroup: "madagascar" },
  "proboscis-monkey": { packs: ["wallacea-australasia", "rainforest-canopy"], wallaceaSide: "sunda", rainforestBlock: "sundaland" },
  "sunda-pangolin": { packs: ["wallacea-australasia", "rainforest-canopy"], wallaceaSide: "sunda", rainforestBlock: "sundaland" },
  "clouded-leopard": { packs: ["wallacea-australasia", "rainforest-canopy"], wallaceaSide: "sunda", rainforestBlock: "sundaland" },
  babirusa: { packs: ["wallacea-australasia", "island-endemics"], wallaceaSide: "wallacea" },
  "spectral-tarsier": { packs: ["wallacea-australasia", "island-endemics"], wallaceaSide: "wallacea" },
  "hawaiian-monk-seal": { packs: ["island-endemics"], islandGroup: "other" },
  "weddell-seal": { packs: ["alpine-polar"] },
  "leopard-seal": { packs: ["alpine-polar"] },
  "gila-monster": { packs: ["desert-rain-shadow"] },
  "thorny-devil": { packs: ["desert-rain-shadow", "wallacea-australasia"], wallaceaSide: "sahul" },
  "aldabra-giant-tortoise": { packs: ["island-endemics"], islandGroup: "seychelles" },
  narwhal: { packs: ["alpine-polar", "migration-flyways"] },
  "coconut-crab": { packs: ["island-endemics"], islandGroup: "other" },
  "socotra-dragon-blood-tree": { packs: ["island-endemics", "desert-rain-shadow"], islandGroup: "socotra" },
  "antarctic-hair-grass": { packs: ["alpine-polar"] },
  "lord-howe-island-stick-insect": { packs: ["island-endemics"], islandGroup: "other" },
  "galapagos-penguin": { packs: ["island-endemics", "birdsong-masters"], islandGroup: "galapagos" },
  maleo: { packs: ["wallacea-australasia", "island-endemics", "birdsong-masters"], wallaceaSide: "wallacea" },
  "andean-flamingo": { packs: ["alpine-polar", "birdsong-masters"] },
  oilbird: { packs: ["rainforest-canopy", "birdsong-masters"], rainforestBlock: "amazon" },
  wrybill: { packs: ["island-endemics", "birdsong-masters"], islandGroup: "new-zealand" },
  "namaqua-sandgrouse": { packs: ["desert-rain-shadow", "birdsong-masters"] },
  gemsbok: { packs: ["desert-rain-shadow"] },
  "lowland-anoa": { packs: ["wallacea-australasia", "island-endemics"], wallaceaSide: "wallacea" },
  quokka: { packs: ["island-endemics", "wallacea-australasia"], islandGroup: "other", wallaceaSide: "sahul" },
  "saiga-antelope": { packs: ["desert-rain-shadow", "migration-flyways"] },
  olm: { packs: ["island-endemics"], islandGroup: "other" },
  "puya-raimondii": { packs: ["alpine-polar"] },
  "bar-tailed-godwit": { packs: ["migration-flyways", "birdsong-masters"] },
  "blue-whale": { packs: ["migration-flyways"] },
  "panther-chameleon": { packs: ["island-endemics"], islandGroup: "madagascar" },
  "tomato-frog": { packs: ["island-endemics"], islandGroup: "madagascar" },
  emu: { packs: ["wallacea-australasia", "birdsong-masters"], wallaceaSide: "sahul" },
  galah: { packs: ["wallacea-australasia", "birdsong-masters"], wallaceaSide: "sahul" },
  "laughing-kookaburra": { packs: ["wallacea-australasia", "birdsong-masters"], wallaceaSide: "sahul" },
  "rainbow-lorikeet": { packs: ["wallacea-australasia", "birdsong-masters"], wallaceaSide: "sahul" },
  "sulphur-crested-cockatoo": { packs: ["wallacea-australasia", "birdsong-masters"], wallaceaSide: "sahul" },
  "superb-fairywren": { packs: ["wallacea-australasia", "birdsong-masters"], wallaceaSide: "sahul" },
  "tawny-frogmouth": { packs: ["wallacea-australasia", "birdsong-masters"], wallaceaSide: "sahul" },
  "wedge-tailed-eagle": { packs: ["wallacea-australasia", "birdsong-masters"], wallaceaSide: "sahul" },
  "common-brushtail-possum": { packs: ["wallacea-australasia"], wallaceaSide: "sahul" },
  "common-wombat": { packs: ["wallacea-australasia"], wallaceaSide: "sahul" },
  "eastern-grey-kangaroo": { packs: ["wallacea-australasia"], wallaceaSide: "sahul" },
  "short-beaked-echidna": { packs: ["wallacea-australasia"], wallaceaSide: "sahul" },
  "leafy-seadragon": { packs: ["wallacea-australasia"], wallaceaSide: "sahul" },
  "eastern-blue-tongued-skink": { packs: ["wallacea-australasia"], wallaceaSide: "sahul" },
  "frilled-lizard": { packs: ["wallacea-australasia"], wallaceaSide: "sahul" },
  "king-vulture": { packs: ["rainforest-canopy", "birdsong-masters"], rainforestBlock: "amazon" },
  "red-and-green-macaw": { packs: ["rainforest-canopy", "birdsong-masters"], rainforestBlock: "amazon" },
  "amazon-water-lily": { packs: ["rainforest-canopy"], rainforestBlock: "amazon" },
  "goliath-birdeater": { packs: ["rainforest-canopy"], rainforestBlock: "amazon" },
  "hercules-beetle": { packs: ["rainforest-canopy"], rainforestBlock: "amazon" },
  "brown-throated-sloth": { packs: ["rainforest-canopy"], rainforestBlock: "amazon" },
  ocelot: { packs: ["rainforest-canopy"], rainforestBlock: "amazon" },
  "south-american-tapir": { packs: ["rainforest-canopy"], rainforestBlock: "amazon" },
  "dyeing-poison-frog": { packs: ["rainforest-canopy"], rainforestBlock: "amazon" },
  "green-iguana": { packs: ["rainforest-canopy"], rainforestBlock: "amazon" },
  "gaboon-viper": { packs: ["rainforest-canopy"], rainforestBlock: "congo" },
  "emperor-scorpion": { packs: ["rainforest-canopy"], rainforestBlock: "congo" },
  "victoria-crowned-pigeon": { packs: ["rainforest-canopy", "birdsong-masters"], rainforestBlock: "new-guinea" },
  "oriental-pied-hornbill": { packs: ["rainforest-canopy", "birdsong-masters"], rainforestBlock: "sundaland" },
  "atlas-moth": { packs: ["rainforest-canopy"], rainforestBlock: "sundaland" },
  "corpse-flower": { packs: ["rainforest-canopy"], rainforestBlock: "sundaland" },
  "malayan-tapir": { packs: ["rainforest-canopy"], rainforestBlock: "sundaland" },
  "king-cobra": { packs: ["rainforest-canopy"], rainforestBlock: "sundaland" },
  "reticulated-python": { packs: ["rainforest-canopy"], rainforestBlock: "sundaland" },
  "asian-elephant": { packs: ["rainforest-canopy"], rainforestBlock: "sundaland" },
};

function difficultyFromTier(tier: number): 1 | 2 | 3 {
  if (tier <= 2) return 1;
  if (tier === 3) return 2;
  return 3;
}

export function packMetaFor(speciesId: string, difficulty: number, taxon: string): PackMeta {
  const override = OVERRIDES[speciesId];
  const biome =
    WAVE4_BIOMES[speciesId] ??
    WAVE5_BIOMES[speciesId] ??
    WAVE6_BIOMES[speciesId] ??
    WAVE13_BIOMES[speciesId] ??
    WAVE350_BIOMES[speciesId] ??
    WAVE750_BIOMES[speciesId];
  const seeded = biome ? BIOME_TO_PACK[biome] : undefined;
  const packs = new Set<PackSlug>(override?.packs ?? (seeded ? [seeded] : []));
  if (taxon === "Birds") packs.add("birdsong-masters");
  return {
    packs: [...packs],
    packDifficulty: override?.packDifficulty ?? difficultyFromTier(difficulty),
    islandGroup: override?.islandGroup,
    wallaceaSide: override?.wallaceaSide,
    rainforestBlock: override?.rainforestBlock,
  };
}
