import { beforeEach, describe, expect, it } from "vitest";
import { applyCloudSnapshot } from "./cloudSync";
import { readCousinsRuns } from "@/domain/cousinsOrTwins";
import { readConnectionsStore } from "./connectionsStorage";
import { loadAtlas, loadDisplayName, loadRuns, loadStats } from "./storage";
import { listTransectDailyRuns } from "./transectStorage";

describe("cloud snapshot hydration", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("hydrates name, streak, atlas, daily scores, and field-mode finishes", () => {
    applyCloudSnapshot({
      displayName: "Connor Barrett",
      streak: 6,
      bestDaily: 880,
      atlas: [
        {
          speciesId: "snow-leopard",
          discoveredAt: "2026-12-20T12:00:00.000Z",
          bestPercent: 92,
          bestPoints: 92,
          timesSeen: 1,
          lastMode: "daily",
        },
      ],
      runs: [
        {
          dateKey: "2026-12-27",
          mode: "daily",
          totalScore: 812,
          roundScores: [90, 80, 160, 240, 242],
          completedAt: "2026-12-27T12:00:00.000Z",
          source: "official",
        },
      ],
      modeRuns: [
        {
          mode: "transect",
          dateKey: "2026-12-27",
          score: 358,
          maxScore: 500,
          perfectCount: 1,
          mistakes: 4,
          completedAt: "2026-12-27T13:00:00.000Z",
        },
        {
          mode: "cousins",
          dateKey: "2026-12-27",
          score: 4,
          maxScore: 5,
          perfectCount: 0,
          mistakes: 1,
          completedAt: "2026-12-27T13:10:00.000Z",
        },
        {
          mode: "connections",
          dateKey: "2026-12-27",
          score: 3,
          maxScore: 3,
          perfectCount: 1,
          mistakes: 0,
          completedAt: "2026-12-27T13:20:00.000Z",
        },
      ],
    });

    expect(loadDisplayName()).toBe("Connor Barrett");
    expect(loadStats().streak.current).toBe(6);
    expect(loadStats().bestDailyScore).toBe(880);
    expect(loadAtlas()).toHaveLength(1);
    expect(loadRuns()[0]?.totalScore).toBe(812);
    expect(loadRuns()[0]?.guesses).toHaveLength(5);
    expect(listTransectDailyRuns()[0]?.totalScore).toBe(358);
    expect(readCousinsRuns(window.localStorage)[0]?.score).toBe(4);
    expect(readConnectionsStore().runs["2026-12-27"]?.status).toBe("won");
  });
});
