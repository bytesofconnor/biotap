import { afterEach, describe, expect, it } from "vitest";
import { GET, POST } from "./route";

const ORIGINAL = process.env.NEXT_PUBLIC_CONVEX_URL;

afterEach(() => {
  if (ORIGINAL == null) delete process.env.NEXT_PUBLIC_CONVEX_URL;
  else process.env.NEXT_PUBLIC_CONVEX_URL = ORIGINAL;
});

describe("mode runs API", () => {
  it("keeps Cousins percentiles local when Convex is unconfigured", async () => {
    delete process.env.NEXT_PUBLIC_CONVEX_URL;
    const response = await GET(
      new Request("http://localhost/api/biotap/mode-runs?mode=cousins&dateKey=2026-12-26&score=4"),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      live: false,
      percentile: null,
      reason: "convex_unconfigured",
    });
  });

  it("accepts a finished Cousins run locally without Convex", async () => {
    delete process.env.NEXT_PUBLIC_CONVEX_URL;
    const response = await POST(
      new Request("http://localhost/api/biotap/mode-runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "cousins",
          playerKey: "local-1",
          dateKey: "2026-12-26",
          score: 4,
          maxScore: 5,
          perfectCount: 0,
          mistakes: 1,
          completedAt: "2026-12-26T12:00:00.000Z",
        }),
      }),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true, mode: "local" });
  });

  it("rejects malformed player keys and scores when Convex is configured", async () => {
    process.env.NEXT_PUBLIC_CONVEX_URL = "https://example.convex.cloud";
    const badKey = await POST(
      new Request("http://localhost/api/biotap/mode-runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "cousins",
          playerKey: "bad key",
          dateKey: "2026-12-26",
          score: 4,
          maxScore: 5,
          perfectCount: 0,
          mistakes: 1,
          completedAt: "2026-12-26T12:00:00.000Z",
        }),
      }),
    );
    expect(badKey.status).toBe(400);

    const badScore = await POST(
      new Request("http://localhost/api/biotap/mode-runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "cousins",
          playerKey: "local-1",
          dateKey: "2026-12-26",
          score: 99,
          maxScore: 5,
          perfectCount: 0,
          mistakes: 1,
          completedAt: "2026-12-26T12:00:00.000Z",
        }),
      }),
    );
    expect(badScore.status).toBe(400);
  });
});
