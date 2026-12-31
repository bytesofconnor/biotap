import { afterEach, describe, expect, it } from "vitest";
import { CONNECTIONS_STORAGE_KEY } from "./connectionsStorage";
import { readFieldSlate } from "./fieldSlate";
import { PLAY_SESSION_KEY } from "./playSession";
import { COUSINS_PROGRESS_KEY, COUSINS_STORAGE_KEY } from "@/domain/cousinsOrTwins";
import { TRANSECT_PROGRESS_KEY } from "./transectStorage";
import { TRANSECT_STORAGE_KEY } from "@/domain/transect";

describe("field slate live card state", () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it("starts idle and points Continue at Daily 5", () => {
    const slate = readFieldSlate("2026-12-26");
    expect(slate.completedCount).toBe(0);
    expect(slate.continueHref).toBe("/play/daily");
    expect(slate.continueLabel).toBe("Continue Today's Slate");
    expect(slate.cards.map((card) => card.status)).toEqual(["idle", "idle", "idle", "idle"]);
    expect(slate.cards.map((card) => card.cta)).toEqual([
      "Play Daily 5",
      "Play grid",
      "Play face-off",
      "Play Transect",
    ]);
    expect(new Set(slate.cards.map((card) => card.cta)).size).toBe(slate.cards.length);
    expect(slate.cards.map((card) => card.href)).toEqual(["/play/daily", "/connections", "/cousins", "/transect"]);
  });

  it("reads in-progress and completed scores from local stores", () => {
    window.localStorage.setItem(
      PLAY_SESSION_KEY,
      JSON.stringify({
        date: "2026-12-26",
        mode: "daily",
        roundIndex: 2,
        guesses: [{ speciesId: "snow-leopard" }],
        pending: null,
        revealed: false,
        photoHint: false,
        deductionHints: 0,
        mobilePhase: "dossier",
        runStarted: true,
      }),
    );
    window.localStorage.setItem(
      CONNECTIONS_STORAGE_KEY,
      JSON.stringify({
        runs: {
          "2026-12-26": {
            date: "2026-12-26",
            puzzleId: "first-light",
            selected: [],
            remaining: [],
            shuffleNonce: 0,
            solvedGroupIds: ["a", "b", "c"],
            mistakes: 1,
            guesses: [],
            status: "won",
          },
        },
        streak: { current: 1, best: 1, lastWonDate: "2026-12-26" },
      }),
    );
    window.localStorage.setItem(
      COUSINS_PROGRESS_KEY,
      JSON.stringify({
        date: "2026-12-26",
        pairIds: ["a"],
        guesses: [{ pairId: "a", choice: "cousins", correct: true }],
        index: 1,
        phase: "play",
        lastChoice: "cousins",
      }),
    );
    window.localStorage.setItem(
      TRANSECT_STORAGE_KEY,
      JSON.stringify({
        daily: {
          "2026-12-26": {
            date: "2026-12-26",
            mode: "daily",
            puzzleNumber: 360,
            speciesIds: ["marine-iguana"],
            guesses: [],
            totalScore: 420,
            completedAt: "2026-12-26T12:00:00.000Z",
          },
        },
        practice: null,
      }),
    );

    const slate = readFieldSlate("2026-12-26");
    expect(slate.cards.find((card) => card.id === "daily")).toMatchObject({
      status: "playing",
      progressLabel: "Round 3 of 5",
      cta: "Resume Daily 5",
    });
    expect(slate.cards.find((card) => card.id === "connections")).toMatchObject({
      status: "done",
      resultLabel: "3/3 solved",
    });
    expect(slate.cards.find((card) => card.id === "cousins")).toMatchObject({
      status: "playing",
      progressLabel: "Matchup 2 of 5",
    });
    expect(slate.cards.find((card) => card.id === "transect")).toMatchObject({
      status: "done",
      resultLabel: "420 / 500",
    });
    expect(slate.completedCount).toBe(2);
    expect(slate.continueLabel).toBe("Resume Daily 5");
  });

  it("marks Daily 5 complete from the saved run score", () => {
    window.localStorage.setItem(
      "biotap:v1:runs",
      JSON.stringify([
        {
          id: "run",
          date: "2026-12-26",
          mode: "daily",
          puzzleNumber: 360,
          guesses: [{ speciesId: "snow-leopard" }],
          totalScore: 570,
          maxScore: 1000,
          perfects: 0,
          completedAt: "2026-12-26T12:00:00.000Z",
        },
      ]),
    );
    window.localStorage.setItem(
      COUSINS_STORAGE_KEY,
      JSON.stringify([
        {
          date: "2026-12-26",
          puzzleNumber: 360,
          mode: "daily",
          pairIds: ["a"],
          guesses: [],
          score: 4,
          completedAt: "2026-12-26T12:00:00.000Z",
        },
      ]),
    );
    window.localStorage.removeItem(TRANSECT_PROGRESS_KEY);

    const slate = readFieldSlate("2026-12-26");
    expect(slate.cards.find((card) => card.id === "daily")?.resultLabel).toBe("570 / 1,000");
    expect(slate.cards.find((card) => card.id === "cousins")?.resultLabel).toBe("4/5 correct");
    expect(slate.continueLabel).toBe("Next up: BioConnections");
  });
});
