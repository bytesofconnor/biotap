import { describe, expect, it } from "vitest";
import { SPECIES_BY_ID, SPECIES_CATALOG } from "@/data";
import {
  CONNECTIONS_GROUP_COUNT,
  CONNECTIONS_GROUP_SIZE,
  CONNECTIONS_PUZZLES,
  CONNECTIONS_TILE_COUNT,
  connectionsPuzzleForDate,
  connectionsPuzzleIndexForDate,
  connectionsPuzzleNumber,
  connectionsSilhouetteFor,
  evaluateConnectionsGuess,
  formatConnectionsShareText,
  nextConnectionsHintGroup,
  shuffledSpeciesIds,
  speciesIdsForPuzzle,
} from "./connections";

describe("BioConnections puzzle library", () => {
  it("ships at least 14 verified 3×3 boards from the live catalog", () => {
    expect(CONNECTIONS_PUZZLES.length).toBeGreaterThanOrEqual(14);
    expect(SPECIES_CATALOG).toHaveLength(SPECIES_CATALOG.length);
    expect(CONNECTIONS_GROUP_SIZE).toBe(3);
    expect(CONNECTIONS_GROUP_COUNT).toBe(3);
    expect(CONNECTIONS_TILE_COUNT).toBe(9);

    for (const puzzle of CONNECTIONS_PUZZLES) {
      expect(puzzle.groups).toHaveLength(3);
      const ids = speciesIdsForPuzzle(puzzle);
      expect(ids).toHaveLength(9);
      expect(new Set(ids).size).toBe(9);
      const tiers = puzzle.groups.map((group) => group.tier).sort();
      expect(tiers).toEqual([1, 2, 3]);

      for (const group of puzzle.groups) {
        expect(group.speciesIds).toHaveLength(3);
        expect(group.insight.split(" ").length).toBeGreaterThanOrEqual(8);
        expect(group.insight.endsWith(".")).toBe(true);
        for (const speciesId of group.speciesIds) {
          expect(SPECIES_BY_ID[speciesId], `${puzzle.id} ${speciesId}`).toBeTruthy();
        }
      }
    }
  });

  it("selects a deterministic daily puzzle and puzzle number from the date", () => {
    const first = connectionsPuzzleForDate("2026-01-01");
    const again = connectionsPuzzleForDate("2026-01-01");
    const next = connectionsPuzzleForDate("2026-01-02");
    expect(first.id).toBe(again.id);
    expect(connectionsPuzzleIndexForDate("2026-01-01")).toBe(0);
    expect(next.id).not.toBe(first.id);
    expect(connectionsPuzzleNumber("2026-01-01")).toBe(1);
    expect(connectionsPuzzleForDate("2026-01-17").id).toBe(first.id);
    expect(shuffledSpeciesIds(first, "2026-01-01")).toEqual(shuffledSpeciesIds(first, "2026-01-01"));
    expect(shuffledSpeciesIds(first, "2026-01-01")).not.toEqual(speciesIdsForPuzzle(first));
  });

  it("detects a correct group, a one-away miss, and a plain miss", () => {
    const puzzle = CONNECTIONS_PUZZLES[0]!;
    const [easy, mid, hard] = puzzle.groups;
    expect(evaluateConnectionsGuess(puzzle, easy.speciesIds, [])).toEqual({ kind: "correct", group: easy });
    expect(
      evaluateConnectionsGuess(puzzle, [easy.speciesIds[0], easy.speciesIds[1], mid.speciesIds[0]], []),
    ).toEqual({ kind: "one-away" });
    expect(
      evaluateConnectionsGuess(puzzle, [easy.speciesIds[0], mid.speciesIds[0], hard.speciesIds[0]], []),
    ).toEqual({ kind: "wrong" });
    expect(evaluateConnectionsGuess(puzzle, easy.speciesIds, [], [easy.speciesIds])).toEqual({ kind: "already-guessed" });
  });

  it("reveals the next unsolved theme as a hint", () => {
    const puzzle = CONNECTIONS_PUZZLES[0]!;
    expect(nextConnectionsHintGroup(puzzle, [])?.id).toBe(puzzle.groups[0].id);
    expect(nextConnectionsHintGroup(puzzle, [puzzle.groups[0].id], [puzzle.groups[1].id])?.id).toBe(puzzle.groups[2].id);
  });

  it("maps catalog species onto calm taxon silhouettes", () => {
    expect(connectionsSilhouetteFor(SPECIES_BY_ID.kakapo!)).toBe("Bird");
    expect(connectionsSilhouetteFor(SPECIES_BY_ID["snow-leopard"]!)).toBe("Mammal");
    expect(connectionsSilhouetteFor(SPECIES_BY_ID["komodo-dragon"]!)).toBe("Reptile");
    expect(connectionsSilhouetteFor(SPECIES_BY_ID.axolotl!)).toBe("Amphibian");
    expect(connectionsSilhouetteFor(SPECIES_BY_ID["whale-shark"]!)).toBe("Fish");
    expect(connectionsSilhouetteFor(SPECIES_BY_ID["blue-whale"]!)).toBe("Marine");
  });

  it("formats a spoiler-free emoji share card", () => {
    const puzzle = CONNECTIONS_PUZZLES[0]!;
    const text = formatConnectionsShareText({
      puzzleNumber: 12,
      puzzle,
      solvedCount: 3,
      won: true,
      origin: "https://biotap-zeta.vercel.app",
      guesses: [
        { speciesIds: puzzle.groups[0].speciesIds },
        { speciesIds: [puzzle.groups[1].speciesIds[0], puzzle.groups[1].speciesIds[1], puzzle.groups[2].speciesIds[0]] },
        { speciesIds: puzzle.groups[1].speciesIds },
        { speciesIds: puzzle.groups[2].speciesIds },
      ],
    });
    expect(text).toBe(
      [
        "Wallacea Connections #12 · 3/3",
        "🟨🟨🟨",
        "🟩🟩🟦",
        "🟩🟩🟩",
        "🟦🟦🟦",
        "https://biotap-zeta.vercel.app/connections",
      ].join("\n"),
    );
    expect(text).not.toMatch(/kakapo|penguin|tuatara/i);
  });
});
