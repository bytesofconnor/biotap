import { describe, expect, it } from "vitest";
import { SPECIES_BY_ID } from "@/data/species";
import { SPECIMEN_MODELS } from "@/data/specimenModels";
import {
  COUSINS_DAILY_SIZE,
  COUSINS_PAIRS,
  buildCousinsDaily,
  buildCousinsPractice,
  cousinsCatalogIssues,
  cousinsShareEmojiRow,
  findCousinsDailyRun,
  formatCousinsShareText,
  wordCount,
  writeCousinsRun,
  type CousinsRun,
} from "./cousinsOrTwins";
import {
  COUSINS_CHOICE_COPY,
  cousinsBranchNeighbors,
  cousinsDivergenceRank,
  cousinsExploreBranches,
  cousinsPairTaxonomy,
  cousinsTaxonomicLadder,
  cousinsTaxonomyIssues,
  glossCousinsCopy,
} from "./cousinsTaxonomy";

describe("Cousins or Twins catalog", () => {
  it("ships at least 20 verified 3D pairs with valid species and models", () => {
    expect(COUSINS_PAIRS.length).toBeGreaterThanOrEqual(20);
    expect(cousinsCatalogIssues()).toEqual([]);
    for (const pair of COUSINS_PAIRS) {
      expect(SPECIES_BY_ID[pair.leftId], pair.leftId).toBeTruthy();
      expect(SPECIES_BY_ID[pair.rightId], pair.rightId).toBeTruthy();
      expect(SPECIMEN_MODELS[pair.leftId], pair.leftId).toBeTruthy();
      expect(SPECIMEN_MODELS[pair.rightId], pair.rightId).toBeTruthy();
      expect(SPECIES_BY_ID[pair.leftId]?.media.model3dUrl).toMatch(/^\/models\/.+\.glb$/);
      expect(SPECIES_BY_ID[pair.rightId]?.media.model3dUrl).toMatch(/^\/models\/.+\.glb$/);
    }
  });

  it("balances cousins and twins and keeps vivid 4–6 word hooks", () => {
    const cousins = COUSINS_PAIRS.filter((pair) => pair.answer === "cousins").length;
    const twins = COUSINS_PAIRS.filter((pair) => pair.answer === "twins").length;
    expect(cousins).toBeGreaterThan(0);
    expect(twins).toBeGreaterThan(0);
    expect(Math.abs(cousins - twins)).toBeLessThanOrEqual(2);
    for (const pair of COUSINS_PAIRS) {
      expect(wordCount(pair.hook)).toBeGreaterThanOrEqual(4);
      expect(wordCount(pair.hook)).toBeLessThanOrEqual(6);
      expect(pair.revealStory.length).toBeGreaterThan(40);
    }
  });

  it("keeps verified taxonomy, shared ranks, and plain-English trait copy", () => {
    expect(cousinsTaxonomyIssues(COUSINS_PAIRS)).toEqual([]);
    expect(COUSINS_PAIRS.length).toBeGreaterThanOrEqual(80);
    expect(COUSINS_CHOICE_COPY.cousins.title).toBe("Relatives");
    expect(COUSINS_CHOICE_COPY.twins.title).toBe("Lookalikes");
    expect(COUSINS_CHOICE_COPY.cousins.subtitle).toBe("Close family · Inherited trait");
    expect(COUSINS_CHOICE_COPY.twins.subtitle).toBe("Distant branches · Evolved separately");
    expect(glossCousinsCopy("zygodactyl feet")).toBe("two-toes-forward, two-back gripping feet");

    const emperorKing = cousinsPairTaxonomy(COUSINS_PAIRS.find((pair) => pair.id === "emperor-king-penguins")!);
    expect(emperorKing?.sharedRank).toBe("Genus");
    expect(emperorKing?.sharedRankValue).toBe("Aptenodytes");
    expect(emperorKing?.left.className).toBe("Aves");

    const foxes = cousinsPairTaxonomy(COUSINS_PAIRS.find((pair) => pair.id === "arctic-fennec-foxes")!);
    expect(foxes?.sharedRank).toBe("Genus");
    expect(foxes?.sharedRankValue).toBe("Vulpes");

    const puffin = cousinsPairTaxonomy(COUSINS_PAIRS.find((pair) => pair.id === "emperor-atlantic-puffin")!);
    expect(puffin?.left.order).toBe("Sphenisciformes");
    expect(puffin?.right.order).toBe("Charadriiformes");
    expect(puffin?.deepSharedValue).toBe("Aves");

    const giants = cousinsPairTaxonomy(COUSINS_PAIRS.find((pair) => pair.id === "leatherback-whale-shark")!);
    expect(giants?.left.className).toBe("Reptilia");
    expect(giants?.right.className).toBe("Chondrichthyes");
    expect(giants?.deepSharedValue).toBe("Vertebrata");
  });

  it("builds a verified full ladder with shared trunk, split rank, and atlas neighbors", () => {
    const emperorKing = COUSINS_PAIRS.find((pair) => pair.id === "emperor-king-penguins")!;
    const emperorLadder = cousinsTaxonomicLadder(emperorKing);
    expect(emperorLadder.map((rung) => rung.rank)).toEqual([
      "Phylum",
      "Class",
      "Order",
      "Family",
      "Genus",
      "Species",
    ]);
    expect(emperorLadder.filter((rung) => rung.shared).map((rung) => rung.rank)).toEqual([
      "Phylum",
      "Class",
      "Order",
      "Family",
      "Genus",
    ]);
    expect(cousinsDivergenceRank(emperorKing)).toBe("Species");
    expect(emperorLadder[0]?.leftClue).toMatch(/nerve cord/i);
    expect(cousinsExploreBranches(emperorKing).shared?.neighbors.length).toBeGreaterThan(0);
    expect(cousinsExploreBranches(emperorKing).shared?.neighbors[0]?.href).toMatch(/^\/atlas\?species=/);

    const puffin = COUSINS_PAIRS.find((pair) => pair.id === "emperor-atlantic-puffin")!;
    expect(cousinsDivergenceRank(puffin)).toBe("Order");
    expect(cousinsTaxonomicLadder(puffin).find((rung) => rung.rank === "Class")?.shared).toBe(true);

    const whales = cousinsPairTaxonomy(COUSINS_PAIRS.find((pair) => pair.id === "beluga-narwhal")!);
    expect(whales?.left.order).toBe("Cetacea");
    expect(whales?.right.order).toBe("Cetacea");
    expect(cousinsDivergenceRank(COUSINS_PAIRS.find((pair) => pair.id === "beluga-narwhal")!)).toBe("Genus");

    const giants = COUSINS_PAIRS.find((pair) => pair.id === "leatherback-whale-shark")!;
    expect(cousinsDivergenceRank(giants)).toBe("Class");
    expect(cousinsBranchNeighbors(giants, "Order", "left").every((row) => row.href.startsWith("/atlas?species="))).toBe(
      true,
    );
  });
});

describe("Cousins or Twins Daily 5", () => {
  it("selects a deterministic balanced Daily 5 for a given date", () => {
    const first = buildCousinsDaily("2026-12-26");
    const second = buildCousinsDaily("2026-12-26");
    expect(first.map((pair) => pair.id)).toEqual(second.map((pair) => pair.id));
    expect(first).toHaveLength(COUSINS_DAILY_SIZE);
    expect(new Set(first.map((pair) => pair.id)).size).toBe(COUSINS_DAILY_SIZE);
    const cousins = first.filter((pair) => pair.answer === "cousins").length;
    expect(cousins === 2 || cousins === 3).toBe(true);
  });

  it("changes the Daily 5 across dates and keeps practice seeded", () => {
    const a = buildCousinsDaily("2026-12-26").map((pair) => pair.id).join(",");
    const b = buildCousinsDaily("2026-12-27").map((pair) => pair.id).join(",");
    expect(a).not.toEqual(b);
    expect(buildCousinsPractice("replay-1").map((pair) => pair.id)).toEqual(
      buildCousinsPractice("replay-1").map((pair) => pair.id),
    );
    expect(buildCousinsPractice("replay-1")).toHaveLength(COUSINS_PAIRS.length);
  });
});

describe("Cousins or Twins share text and persistence", () => {
  it("formats a spoiler-free score line and emoji row", () => {
    const guesses = [
      { correct: true },
      { correct: true },
      { correct: false },
      { correct: true },
      { correct: true },
    ];
    expect(cousinsShareEmojiRow(guesses)).toBe("🟩🟩⬛🟩🟩");
    expect(
      formatCousinsShareText({
        puzzleNumber: 12,
        score: 4,
        guesses,
      }),
    ).toBe(
      "WALLACEA · RELATIVES #12\n4 / 5 field calls\n🟩🟩⬛🟩🟩\nClose family or distant lookalikes\nhttps://biotap-zeta.vercel.app/cousins",
    );
  });

  it("keeps the first completed Daily 5 score in localStorage", () => {
    const memory = new Map<string, string>();
    const storage = {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value);
      },
    };
    const first: CousinsRun = {
      date: "2026-12-26",
      puzzleNumber: 360,
      mode: "daily",
      pairIds: ["emperor-king-penguins"],
      guesses: [{ pairId: "emperor-king-penguins", choice: "cousins", correct: true }],
      score: 5,
      completedAt: "2026-12-26T12:00:00.000Z",
    };
    writeCousinsRun(storage, first);
    writeCousinsRun(storage, { ...first, score: 1, completedAt: "2026-12-26T18:00:00.000Z" });
    const stored = findCousinsDailyRun(
      JSON.parse(memory.get("biotap:v1:cousinsRuns") ?? "[]") as CousinsRun[],
      "2026-12-26",
    );
    expect(stored?.score).toBe(5);
  });
});
