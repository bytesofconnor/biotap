import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchModeDailyStanding, persistModeRunRemote } from "./convexModeRuns";

const ORIGINAL = process.env.NEXT_PUBLIC_CONVEX_URL;

describe("mode run Convex client fallback", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    if (ORIGINAL == null) delete process.env.NEXT_PUBLIC_CONVEX_URL;
    else process.env.NEXT_PUBLIC_CONVEX_URL = ORIGINAL;
    vi.unstubAllGlobals();
  });

  it("stays local and skips the network when Convex is unconfigured", async () => {
    delete process.env.NEXT_PUBLIC_CONVEX_URL;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await persistModeRunRemote({
      mode: "connections",
      dateKey: "2026-12-26",
      score: 4,
      maxScore: 4,
      perfectCount: 1,
      mistakes: 0,
      completedAt: "2026-12-26T12:00:00.000Z",
    });
    await persistModeRunRemote({
      mode: "cousins",
      dateKey: "2026-12-26",
      score: 4,
      maxScore: 5,
      perfectCount: 0,
      mistakes: 1,
      completedAt: "2026-12-26T12:00:00.000Z",
    });
    expect(fetchMock).not.toHaveBeenCalled();
    await expect(fetchModeDailyStanding("connections", "2026-12-26", 4)).resolves.toMatchObject({
      live: false,
      percentile: null,
      betterThanCopy: null,
    });
    await expect(fetchModeDailyStanding("cousins", "2026-12-26", 4)).resolves.toMatchObject({
      live: false,
      percentile: null,
      betterThanCopy: null,
    });
  });

  it("queues a retry when the live field log is unreachable", async () => {
    process.env.NEXT_PUBLIC_CONVEX_URL = "https://example.convex.cloud";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      }),
    );
    await persistModeRunRemote({
      mode: "cousins",
      playerKey: "local-1",
      dateKey: "2026-12-26",
      score: 5,
      maxScore: 5,
      perfectCount: 1,
      mistakes: 0,
      completedAt: "2026-12-26T12:00:00.000Z",
    });
    const queued = JSON.parse(window.localStorage.getItem("biotap:v1:modeRunRetry") ?? "[]") as unknown[];
    expect(queued).toHaveLength(1);
  });
});
