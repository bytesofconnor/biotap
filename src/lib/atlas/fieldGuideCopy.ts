import { SPECIES_CATALOG, getSpecies } from "@/data";
import { REALM_DEFINITIONS } from "@/data/realms";
import type { BiogeographicRealm, Species, TaxonGroup } from "@/domain/types";
import { TAXON_GROUPS, WWF_REALMS } from "@/domain/types";
import { DRIVER_ORDER, DRIVERS, driverForSpecies, type DriverId } from "@/lib/earthForces/drivers";

export type AtlasGuideKind = "realm" | "taxon" | "force";

export type AtlasGuideItemCopy = {
  id: string;
  label: string;
  blurb: string;
  stripBlurb: string;
  tip: string;
  exampleSpeciesId: string;
};

export type AtlasGuideConceptCopy = {
  kind: AtlasGuideKind;
  title: string;
  sentence: string;
  tip: string;
  items: AtlasGuideItemCopy[];
};

const REALM_COPY: Record<BiogeographicRealm, Omit<AtlasGuideItemCopy, "id" | "label">> = {
  Palearctic: {
    blurb: "Europe, North Africa, and Asia north of the Himalayan mountain wall.",
    stripBlurb: "Europe, North Africa, and northern Asia.",
    tip: "Look for cold winters, wide forests, and animals that can handle snow.",
    exampleSpeciesId: "giant-panda",
  },
  Nearctic: {
    blurb: "North America, from the Mexican plateau up to the high Arctic.",
    stripBlurb: "North America, from Mexico’s plateau to the Arctic.",
    tip: "A bald eagle over a northern lake is a classic Nearctic scene.",
    exampleSpeciesId: "bald-eagle",
  },
  Neotropical: {
    blurb: "Central and South America, the Caribbean, and tropical Mexico.",
    stripBlurb: "Central and South America, plus the Caribbean.",
    tip: "Warm rainforests and big rivers hide many of this realm’s animals.",
    exampleSpeciesId: "jaguar",
  },
  Afrotropical: {
    blurb: "Sub-Saharan Africa, Madagascar, and the southern Arabian fringe.",
    stripBlurb: "Africa south of the Sahara, plus Madagascar.",
    tip: "Madagascar’s lemurs evolved apart after the island split away.",
    exampleSpeciesId: "african-bush-elephant",
  },
  Indomalayan: {
    blurb: "South and Southeast Asia west of Wallace’s Line.",
    stripBlurb: "South and Southeast Asia, west of Wallace’s Line.",
    tip: "Tigers and orangutans live on this Asian side of the deep-water divide.",
    exampleSpeciesId: "bengal-tiger",
  },
  Australasian: {
    blurb: "Australia, New Guinea, Wallacea, and New Zealand.",
    stripBlurb: "Australia, New Guinea, Wallacea, and New Zealand.",
    tip: "Kangaroos and other marsupials are a hallmark of this realm.",
    exampleSpeciesId: "red-kangaroo",
  },
  Antarctic: {
    blurb: "Ice, polar desert, and the Southern Ocean fringe around Antarctica.",
    stripBlurb: "Antarctic ice, polar desert, and nearby seas.",
    tip: "Life here is built for ice, wind, and a short summer.",
    exampleSpeciesId: "emperor-penguin",
  },
  Oceanic: {
    blurb: "Open-ocean animals such as the Blue Whale, Ocean Sunfish, and Leatherback Sea Turtle, plus remote Pacific islands far from continental shelves.",
    stripBlurb: "Open oceans and remote Pacific islands.",
    tip: "Some Oceanic species roam whole seas; others never leave one island chain.",
    exampleSpeciesId: "blue-whale",
  },
};

const TAXON_COPY: Record<TaxonGroup, Omit<AtlasGuideItemCopy, "id" | "label">> = {
  Birds: {
    blurb: "Feathered animals, from forest songbirds to ocean wanderers.",
    stripBlurb: "Feathered animals, from forests to open seas.",
    tip: "If it has feathers and a beak, it belongs in Birds.",
    exampleSpeciesId: "bald-eagle",
  },
  Mammals: {
    blurb: "Animals that feed their young with milk. In this Atlas that includes many whales, seals, and other sea mammals.",
    stripBlurb: "Milk-feeding animals, including many whales and seals.",
    tip: "A whale can be a mammal even though it lives in the ocean.",
    exampleSpeciesId: "giant-panda",
  },
  "Reptiles & Amphibians": {
    blurb: "Scaly reptiles and moist-skinned amphibians, such as Komodo dragons, marine iguanas, and axolotls.",
    stripBlurb: "Reptiles and amphibians, from deserts to islands.",
    tip: "Look for scales, shells, or a life that starts in water.",
    exampleSpeciesId: "komodo-dragon",
  },
  "Marine & Plants": {
    blurb: "A mixed Atlas bucket of plants such as Giant Sequoia and Welwitschia, ocean animals such as the Blue Whale, Narwhal, Whale Shark, Ocean Sunfish, and coelacanth, invertebrates such as the Coconut Crab and Lord Howe Island stick insect, and the Leopard Seal. Other whales and seals, including the Beluga and Hawaiian Monk Seal, sit with Mammals.",
    stripBlurb: "Plants, some ocean animals, invertebrates, and the leopard seal.",
    tip: "This group is a catch-all, so check the species card if a whale or seal is missing here.",
    exampleSpeciesId: "giant-sequoia",
  },
};

const FORCE_COPY: Record<DriverId, Omit<AtlasGuideItemCopy, "id" | "label" | "blurb">> = {
  "cold-current": {
    stripBlurb: "Cold ocean water keeps coasts cool and full of food.",
    tip: "Penguins and whales often gather where cold currents bring fish and krill.",
    exampleSpeciesId: "blue-whale",
  },
  "rain-shadow": {
    stripBlurb: "Mountains block rain, leaving dry land on the sheltered side.",
    tip: "Stand on the dry side of a range and you are in a rain shadow.",
    exampleSpeciesId: "american-bison",
  },
  "deep-trench": {
    stripBlurb: "Wallacea’s deep straits kept Asian and Australian land animals apart.",
    tip: "This is Wallace’s Line, not a Mariana-style ocean trench.",
    exampleSpeciesId: "komodo-dragon",
  },
  "gondwana-relic": {
    stripBlurb: "Ancient southern lands split apart, and life here evolved on its own.",
    tip: "Marsupials and egg-laying mammals are living clues to that split.",
    exampleSpeciesId: "red-kangaroo",
  },
  "sky-island": {
    stripBlurb: "High mountains are cool islands of habitat above warmer lowlands.",
    tip: "Climb high enough and the plants and animals change with the cold.",
    exampleSpeciesId: "giant-panda",
  },
  "arid-belt": {
    stripBlurb: "Sinking dry air near 30° north and south makes the great deserts.",
    tip: "Many of the world’s famous deserts sit in this dry belt.",
    exampleSpeciesId: "fennec-fox",
  },
  "equatorial-belt": {
    stripBlurb: "Warm rising air near the equator brings rain and lush forests.",
    tip: "If a place stays warm and wet all year, start looking near the equator.",
    exampleSpeciesId: "jaguar",
  },
  "polar-ice": {
    stripBlurb: "Near the poles, ice and long cold seasons decide who can survive.",
    tip: "Sea ice is a hunting platform, not just frozen water.",
    exampleSpeciesId: "emperor-penguin",
  },
  "temperate-forest": {
    stripBlurb: "Woods and northern forests with real seasons.",
    tip: "Watch for a burst of spring growth after a cold winter.",
    exampleSpeciesId: "bald-eagle",
  },
};

export const ATLAS_GUIDE_CONCEPTS: Record<AtlasGuideKind, AtlasGuideConceptCopy> = {
  realm: {
    kind: "realm",
    title: "Realm",
    sentence:
      "A realm is one of Earth's big life regions, where plants and animals share a long history because oceans, deserts, or mountains kept them apart.",
    tip: "If two places were split by sea or desert for a long time, their wildlife often looks quite different.",
    items: WWF_REALMS.map((realm) => ({
      id: realm,
      label: realm,
      ...REALM_COPY[realm],
    })),
  },
  taxon: {
    kind: "taxon",
    title: "Taxon",
    sentence: "A taxon is a group of living things scientists classify together. Here the Atlas uses four friendly groups.",
    tip: "Start with the big group, then use realm and Earth Forces to narrow the map.",
    items: TAXON_GROUPS.map((taxon) => ({
      id: taxon,
      label: taxon,
      ...TAXON_COPY[taxon],
    })),
  },
  force: {
    kind: "force",
    title: "Earth Forces",
    sentence: "Earth Forces are the climate, geology, and deep-time history that explain why a species lives where it does.",
    tip: "A force is a clue, not a cage: it explains a pattern, then the species card fills in the rest.",
    items: DRIVER_ORDER.map((id) => ({
      id,
      label: DRIVERS[id].label,
      blurb: DRIVERS[id].blurb,
      ...FORCE_COPY[id],
    })),
  },
};

export function atlasGuideConcept(kind: AtlasGuideKind): AtlasGuideConceptCopy {
  return ATLAS_GUIDE_CONCEPTS[kind];
}

export function atlasGuideItem(kind: AtlasGuideKind, id: string): AtlasGuideItemCopy | undefined {
  return ATLAS_GUIDE_CONCEPTS[kind].items.find((item) => item.id === id);
}

export function exampleSpeciesForGuideItem(item: AtlasGuideItemCopy): Species {
  return getSpecies(item.exampleSpeciesId);
}

export function catalogMembersForGuideItem(kind: AtlasGuideKind, id: string): Species[] {
  if (kind === "realm") return SPECIES_CATALOG.filter((species) => species.realm === id);
  if (kind === "taxon") return SPECIES_CATALOG.filter((species) => species.taxon === id);
  return SPECIES_CATALOG.filter((species) => driverForSpecies(species).driverId === id);
}

export function guideItemCounts(
  kind: AtlasGuideKind,
  id: string,
  discoveredIds: Set<string>,
): { found: number; total: number } {
  const members = catalogMembersForGuideItem(kind, id);
  return {
    found: members.filter((species) => discoveredIds.has(species.id)).length,
    total: members.length,
  };
}

export function realmDefinitionBlurb(realm: BiogeographicRealm): string {
  return REALM_DEFINITIONS.find((entry) => entry.realm === realm)?.blurb ?? REALM_COPY[realm].blurb;
}

export function jumpPillLabel(discoveredCount: number): string {
  if (discoveredCount <= 0) return "0 discovered · back to globe ↑";
  if (discoveredCount === 1) return "View 1 species on globe ↑";
  return `View ${discoveredCount} species on globe ↑`;
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
