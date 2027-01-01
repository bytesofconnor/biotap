import { COUSINS_SPECIES, COUSINS_SPECIES_BY_ID } from "@/data/cousinsSpecies";
import type { CousinsAnswer, CousinsPair } from "@/domain/cousinsOrTwins";

export type CousinsTaxonClass = "Aves" | "Mammalia" | "Reptilia" | "Chondrichthyes";

export type CousinsSharedRankName = "Genus" | "Family" | "Order" | "Class" | "Subphylum";

export type CousinsSpeciesTaxonomy = {
  speciesId: string;
  scientificName: string;
  phylum: "Chordata";
  className: CousinsTaxonClass;
  order: string;
  family: string;
  genus: string;
};

export type CousinsLadderRank = "Phylum" | "Class" | "Order" | "Family" | "Genus" | "Species";

export type CousinsLadderRung = {
  rank: CousinsLadderRank;
  left: string;
  right: string;
  shared: boolean;
  leftClue: string | null;
  rightClue: string | null;
};

export type CousinsExploreBranch = {
  rank: "Family" | "Order";
  taxon: string;
  neighbors: CousinsBranchNeighbor[];
};

export type CousinsBranchNeighbor = {
  id: string;
  commonName: string;
  href: string;
};

export type CousinsPairTaxonomy = {
  pairId: string;
  answer: CousinsAnswer;
  left: CousinsSpeciesTaxonomy;
  right: CousinsSpeciesTaxonomy;
  sharedRank: CousinsSharedRankName;
  sharedRankLabel: string;
  sharedRankValue: string;
  deepSharedRank: CousinsSharedRankName;
  deepSharedValue: string;
  divergenceNote: string;
};

export const COUSINS_MODE_TITLE = "Relatives or Lookalikes?";
export const COUSINS_NAV_LABEL = "Relatives";

export const COUSINS_CHOICE_COPY = {
  cousins: {
    title: "Relatives",
    subtitle: "Close family · Inherited trait",
    reveal: "Relatives · Close family · Inherited trait",
  },
  twins: {
    title: "Lookalikes",
    subtitle: "Distant branches · Evolved separately",
    reveal: "Lookalikes · Distant branches · Evolved separately",
  },
} as const;

export const COUSINS_RULES_COPY =
  "All animals share an ancient common ancestor. Relatives: close family · inherited trait. Lookalikes: distant branches · evolved separately.";

export const COUSINS_HEADER_COPY =
  "Swivel both animals. Relatives are close family that inherited a trait. Lookalikes sit on distant branches and evolved separately.";

const GENUS_OVERRIDES: Record<string, string> = {
  vicuna: "Vicugna",
};

// GBIF lists narwhal in Cetacea; the catalog note still says Artiodactyla.
const ORDER_OVERRIDES: Record<string, string> = {
  narwhal: "Cetacea",
};

const CLASS_BY_SPECIES: Record<string, CousinsTaxonClass> = {
  "whale-shark": "Chondrichthyes",
  narwhal: "Mammalia",
  beluga: "Mammalia",
};

function classFromTaxon(speciesId: string, taxon: string): CousinsTaxonClass {
  if (CLASS_BY_SPECIES[speciesId]) return CLASS_BY_SPECIES[speciesId]!;
  if (taxon === "Birds") return "Aves";
  if (taxon === "Mammals") return "Mammalia";
  if (taxon === "Reptiles & Amphibians") return "Reptilia";
  return "Mammalia";
}

function genusFromBinomial(speciesId: string, binomial: string): string {
  return GENUS_OVERRIDES[speciesId] ?? binomial.trim().split(/\s+/)[0] ?? binomial;
}

export function cousinsSpeciesTaxonomy(speciesId: string): CousinsSpeciesTaxonomy | null {
  const species = COUSINS_SPECIES_BY_ID[speciesId];
  if (!species) return null;
  return {
    speciesId,
    scientificName: species.binomial,
    phylum: "Chordata",
    className: classFromTaxon(speciesId, species.taxon),
    order: ORDER_OVERRIDES[speciesId] ?? species.fieldNote.order,
    family: species.fieldNote.family,
    genus: genusFromBinomial(speciesId, species.binomial),
  };
}

const RANK_CLUES: Record<string, string> = {
  Chordata: "Animals with a nerve cord running along the back.",
  Aves: "Feathered animals that lay hard-shelled eggs.",
  Mammalia: "Animals that feed their young with milk.",
  Reptilia: "Animals with dry scales or scutes.",
  Chondrichthyes: "Fish whose skeleton is made of cartilage.",
  Vertebrata: "Animals with a backbone.",
  Sphenisciformes: "Flightless diving birds of the Southern Hemisphere.",
  Charadriiformes: "Shorebirds, gulls, and auks.",
  Carnivora: "Mammals whose teeth are built to catch or shear food.",
  Cetacea: "Whales, dolphins, and porpoises.",
  Artiodactyla: "Even-toed hoofed mammals; modern lists also place whales here.",
  Diprotodontia: "Pouched mammals with two long lower front teeth.",
  Rodentia: "Mammals with ever-growing gnawing teeth.",
  Squamata: "Lizards and snakes.",
  Crocodilia: "Crocodiles and their closest living kin.",
  Psittaciformes: "Parrots, with hooked bills and gripping feet.",
  Piciformes: "Woodpeckers, toucans, and their close kin.",
  Accipitriformes: "Hawks, eagles, and their hunting kin.",
  Strigiformes: "Owls.",
  Procellariiformes: "Ocean birds with tube-shaped nostrils.",
  Cuculiformes: "Cuckoos and roadrunners.",
  Casuariiformes: "Cassowaries and emus.",
  Monotremata: "Egg-laying mammals.",
  Dasyuromorphia: "Australian meat-eating pouched mammals.",
  Testudines: "Turtles and tortoises.",
  Orectolobiformes: "Carpet sharks, including the whale shark.",
  Spheniscidae: "The penguin family.",
  Felidae: "The cat family.",
  Camelidae: "Camels and their South American relatives.",
  Ursidae: "The bear family.",
  Canidae: "Dogs, foxes, and their kin.",
  Psittacidae: "The parrot family.",
  Ramphastidae: "The toucan family.",
  Monodontidae: "Belugas and narwhals.",
  Macropodidae: "Kangaroos, wallabies, and quokkas.",
  Alcidae: "Auks, including puffins.",
  Ailuridae: "The red panda family.",
  Caviidae: "Cavies, including the capybara.",
  Hippopotamidae: "The hippopotamus family.",
  Varanidae: "Monitor lizards.",
  Crocodylidae: "True crocodiles.",
  Phascolarctidae: "The koala family.",
  Diomedeidae: "Albatrosses.",
  Accipitridae: "Hawks and eagles.",
  Strigidae: "Typical owls.",
  Cuculidae: "Cuckoos.",
  Casuariidae: "Cassowaries.",
  Ornithorhynchidae: "The platypus family.",
  Mustelidae: "Weasels, otters, and wolverines.",
  Dasyuridae: "Quolls, dunnarts, and Tasmanian devils.",
  Dermochelyidae: "The leatherback sea turtle family.",
  Rhincodontidae: "The whale shark family.",
};

export function cousinsRankClue(value: string): string | null {
  return RANK_CLUES[value] ?? null;
}

export function cousinsTaxonomicLadder(pair: CousinsPair): CousinsLadderRung[] {
  const taxonomy = cousinsPairTaxonomy(pair);
  if (!taxonomy) return [];
  const rows: Array<[CousinsLadderRank, string, string]> = [
    ["Phylum", taxonomy.left.phylum, taxonomy.right.phylum],
    ["Class", taxonomy.left.className, taxonomy.right.className],
    ["Order", taxonomy.left.order, taxonomy.right.order],
    ["Family", taxonomy.left.family, taxonomy.right.family],
    ["Genus", taxonomy.left.genus, taxonomy.right.genus],
    ["Species", taxonomy.left.scientificName, taxonomy.right.scientificName],
  ];
  return rows.map(([rank, left, right]) => ({
    rank,
    left,
    right,
    shared: left === right,
    leftClue: cousinsRankClue(left),
    rightClue: cousinsRankClue(right),
  }));
}

function neighborsFor(
  pair: CousinsPair,
  rank: "Family" | "Order",
  side: "left" | "right",
  limit = 3,
): CousinsBranchNeighbor[] {
  return cousinsBranchNeighbors(pair, rank, side, limit);
}

export function cousinsExploreBranches(pair: CousinsPair): {
  shared: CousinsExploreBranch | null;
  left: CousinsExploreBranch | null;
  right: CousinsExploreBranch | null;
} {
  const taxonomy = cousinsPairTaxonomy(pair);
  if (!taxonomy) return { shared: null, left: null, right: null };

  const branchFor = (side: "left" | "right"): CousinsExploreBranch | null => {
    const focus = side === "left" ? taxonomy.left : taxonomy.right;
    const familyNeighbors = neighborsFor(pair, "Family", side);
    if (familyNeighbors.length > 0) {
      return { rank: "Family", taxon: focus.family, neighbors: familyNeighbors };
    }
    const orderNeighbors = neighborsFor(pair, "Order", side);
    if (orderNeighbors.length > 0) {
      return { rank: "Order", taxon: focus.order, neighbors: orderNeighbors };
    }
    return null;
  };

  if (taxonomy.left.family === taxonomy.right.family) {
    return { shared: branchFor("left"), left: null, right: null };
  }
  if (taxonomy.left.order === taxonomy.right.order) {
    const left = branchFor("left");
    const right = branchFor("right");
    if (left?.rank === "Family" || right?.rank === "Family") {
      return { shared: null, left, right };
    }
    return { shared: branchFor("left"), left: null, right: null };
  }
  return { shared: null, left: branchFor("left"), right: branchFor("right") };
}

export function cousinsDivergenceRank(pair: CousinsPair): CousinsLadderRank {
  const ladder = cousinsTaxonomicLadder(pair);
  const split = ladder.find((rung) => !rung.shared);
  return split?.rank ?? "Species";
}

export function cousinsCloseness(pair: CousinsPair): { shared: number; total: number; label: string } {
  const ladder = cousinsTaxonomicLadder(pair);
  const shared = ladder.filter((rung) => rung.shared).length;
  const total = ladder.length || 6;
  const tone = pair.answer === "cousins" ? "Close kin" : "Convergent lookalikes";
  return {
    shared,
    total,
    label: `${shared} of ${total} rungs shared · ${tone}`,
  };
}

export function cousinsBranchNeighbors(
  pair: CousinsPair,
  rank: "Family" | "Order",
  side: "left" | "right",
  limit = 3,
): CousinsBranchNeighbor[] {
  const taxonomy = cousinsPairTaxonomy(pair);
  if (!taxonomy) return [];
  const focus = side === "left" ? taxonomy.left : taxonomy.right;
  const value = rank === "Family" ? focus.family : focus.order;
  const exclude = new Set([pair.leftId, pair.rightId]);
  return COUSINS_SPECIES.filter((species) => {
    if (exclude.has(species.id)) return false;
    if (rank === "Family") return species.fieldNote.family === value;
    const order = ORDER_OVERRIDES[species.id] ?? species.fieldNote.order;
    return order === value;
  })
    .sort((a, b) => a.commonName.localeCompare(b.commonName))
    .slice(0, limit)
    .map((species) => ({
      id: species.id,
      commonName: species.commonName,
      href: `/atlas?species=${species.id}`,
    }));
}

function rankLabel(rank: CousinsSharedRankName, value: string): string {
  return `Shared ${rank} · ${value}`;
}

export function cousinsPairTaxonomy(pair: CousinsPair): CousinsPairTaxonomy | null {
  const left = cousinsSpeciesTaxonomy(pair.leftId);
  const right = cousinsSpeciesTaxonomy(pair.rightId);
  if (!left || !right) return null;

  let sharedRank: CousinsSharedRankName = "Subphylum";
  let sharedRankValue = "Vertebrata";
  if (left.genus === right.genus) {
    sharedRank = "Genus";
    sharedRankValue = left.genus;
  } else if (left.family === right.family) {
    sharedRank = "Family";
    sharedRankValue = left.family;
  } else if (left.order === right.order) {
    sharedRank = "Order";
    sharedRankValue = left.order;
  } else if (left.className === right.className) {
    sharedRank = "Class";
    sharedRankValue = left.className;
  }

  const deepSharedRank: CousinsSharedRankName =
    left.className === right.className ? "Class" : "Subphylum";
  const deepSharedValue = left.className === right.className ? left.className : "Vertebrata";

  return {
    pairId: pair.id,
    answer: pair.answer,
    left,
    right,
    sharedRank,
    sharedRankLabel: rankLabel(sharedRank, sharedRankValue),
    sharedRankValue,
    deepSharedRank,
    deepSharedValue,
    divergenceNote: pair.divergenceNote,
  };
}

export function cousinsTreeDescription(pair: CousinsPair): string {
  const taxonomy = cousinsPairTaxonomy(pair);
  if (!taxonomy) return "Taxonomy tree unavailable.";
  const left = `${taxonomy.left.scientificName}, ${taxonomy.left.order}, family ${taxonomy.left.family}`;
  const right = `${taxonomy.right.scientificName}, ${taxonomy.right.order}, family ${taxonomy.right.family}`;
  if (pair.answer === "cousins") {
    return `Relatives tree. ${left} and ${right} merge at ${taxonomy.sharedRankLabel}. Shared rungs run from class ${taxonomy.left.className} through order and family.`;
  }
  return `Lookalikes tree. ${left} and ${right} stay on separate branches, linked by a matching trait that evolved independently, and meet at ${taxonomy.deepSharedRank} ${taxonomy.deepSharedValue}.`;
}

const GLOSSARY: Array<{ pattern: RegExp; replacement: string }> = [
  { pattern: /\bzygodactyl feet\b/gi, replacement: "two-toes-forward, two-back gripping feet" },
  { pattern: /\bzygodactyl\b/gi, replacement: "two-toes-forward, two-back gripping" },
  { pattern: /\bratites\b/gi, replacement: "flightless running birds" },
  { pattern: /\bmacropod cousins\b/gi, replacement: "kangaroo-family cousins" },
  { pattern: /\bmacropods?\b/gi, replacement: "kangaroo-family marsupials" },
  { pattern: /\bcamelids\b/gi, replacement: "camel-family grazers" },
  { pattern: /\bcamelid\b/gi, replacement: "camel-family" },
  { pattern: /\bmonotremes\b/gi, replacement: "egg-laying mammals" },
  { pattern: /\bmonotreme\b/gi, replacement: "egg-laying mammal" },
  { pattern: /\bplacentals?\b/gi, replacement: "live-bearing mammals" },
  { pattern: /\bcrocodilians\b/gi, replacement: "crocodile-line reptiles" },
  { pattern: /\bcrocodilian\b/gi, replacement: "crocodile-line" },
  { pattern: /\bfalse-thumb grip\b/gi, replacement: "wrist-bone grip that works like a thumb" },
  { pattern: /\btalons\b/gi, replacement: "grasping hunter claws" },
];

export function glossCousinsCopy(text: string): string {
  return GLOSSARY.reduce((copy, entry) => copy.replace(entry.pattern, entry.replacement), text);
}

export function cousinsTaxonomyIssues(pairs: CousinsPair[]): string[] {
  const issues: string[] = [];
  const millionYear = /\b\d+(\.\d+)?\s*(million|mya|myr)\b/i;

  for (const pair of pairs) {
    const taxonomy = cousinsPairTaxonomy(pair);
    if (!taxonomy) {
      issues.push(`${pair.id} missing taxonomy`);
      continue;
    }
    for (const side of [taxonomy.left, taxonomy.right]) {
      const species = COUSINS_SPECIES_BY_ID[side.speciesId];
      if (!species) {
        issues.push(`${pair.id} unknown species ${side.speciesId}`);
        continue;
      }
      if (side.scientificName !== species.binomial) {
        issues.push(`${pair.id} ${side.speciesId} scientificName mismatch`);
      }
      if (side.family !== species.fieldNote.family) {
        issues.push(`${pair.id} ${side.speciesId} family mismatch`);
      }
      const expectedOrder = ORDER_OVERRIDES[side.speciesId] ?? species.fieldNote.order;
      if (side.order !== expectedOrder) {
        issues.push(`${pair.id} ${side.speciesId} order mismatch`);
      }
      if (!side.className || !side.genus || side.phylum !== "Chordata") {
        issues.push(`${pair.id} ${side.speciesId} missing class, genus, or phylum`);
      }
    }
    if (millionYear.test(pair.divergenceNote) || millionYear.test(pair.revealStory)) {
      issues.push(`${pair.id} contains a million-year figure`);
    }
    if (pair.answer === "cousins") {
      if (taxonomy.sharedRank !== "Genus" && taxonomy.sharedRank !== "Family") {
        issues.push(`${pair.id} cousins sharedRank is ${taxonomy.sharedRank}`);
      }
      if (taxonomy.left.family !== taxonomy.right.family) {
        issues.push(`${pair.id} cousins do not share a family`);
      }
    } else {
      if (taxonomy.sharedRank === "Genus" || taxonomy.sharedRank === "Family") {
        issues.push(`${pair.id} twins share ${taxonomy.sharedRank}`);
      }
    }
    if (!pair.divergenceNote.includes(taxonomy.left.family) && pair.answer === "cousins") {
      if (!pair.divergenceNote.includes(taxonomy.sharedRankValue)) {
        issues.push(`${pair.id} divergenceNote missing shared rank ${taxonomy.sharedRankValue}`);
      }
    }
    const ladder = cousinsTaxonomicLadder(pair);
    if (ladder[0]?.rank !== "Phylum" || ladder[0].left !== "Chordata" || !ladder[0].shared) {
      issues.push(`${pair.id} ladder missing shared Chordata phylum`);
    }
    let split = false;
    for (const rung of ladder) {
      if (!rung.shared) split = true;
      else if (split) issues.push(`${pair.id} ladder rejoins after ${rung.rank}`);
    }
    const millionYearClue = ladder.some(
      (rung) =>
        (rung.leftClue && millionYear.test(rung.leftClue)) || (rung.rightClue && millionYear.test(rung.rightClue)),
    );
    if (millionYearClue) issues.push(`${pair.id} ladder clue contains a million-year figure`);
  }

  return issues;
}
