import { afterEach, describe, expect, it } from "vitest";
import { CONNECTIONS_STORAGE_KEY } from "./connectionsStorage";
import { dailyModeCta, readDailyModeStatus } from "./dailyModeStatus";
import { COUSINS_PROGRESS_KEY } from "@/domain/cousinsOrTwins";
import { TRANSECT_PROGRESS_KEY } from "./transectStorage";

describe("daily mode hub status", () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it("reports idle, playing, and done from local field-mode stores", () => {
    expect(readDailyModeStatus("2026-12-26")).toEqual({
      connections: "idle",
      cousins: "idle",
      transect: "idle",
    });

    window.localStorage.setItem(
      CONNECTIONS_STORAGE_KEY,
      JSON.stringify({
        runs: {
          "2026-12-26": {
            date: "2026-12-26",
            puzzleId: "first-light",
            selected: ["kakapo"],
            remaining: [],
            shuffleNonce: 0,
            solvedGroupIds: [],
            mistakes: 0,
            guesses: [],
            status: "playing",
          },
        },
        streak: { current: 0, best: 0, lastWonDate: null },
      }),
    );
    window.localStorage.setItem(
      COUSINS_PROGRESS_KEY,
      JSON.stringify({
        date: "2026-12-26",
        pairIds: ["a"],
        guesses: [{ pairId: "a", choice: "cousins", correct: true }],
        index: 0,
        phase: "reveal",
        lastChoice: "cousins",
      }),
    );
    window.localStorage.setItem(
      TRANSECT_PROGRESS_KEY,
      JSON.stringify({
        date: "2026-12-26",
        mode: "daily",
        speciesIds: ["marine-iguana"],
        guesses: [],
        roundIndex: 0,
        meters: 120,
        locked: false,
      }),
    );

    expect(readDailyModeStatus("2026-12-26")).toEqual({
      connections: "playing",
      cousins: "playing",
      transect: "playing",
    });
    expect(dailyModeCta("playing", "Play", "Continue", "Review")).toBe("Continue");
  });
});
