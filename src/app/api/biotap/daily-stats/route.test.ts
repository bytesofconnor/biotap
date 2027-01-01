import { afterEach, describe, expect, it } from "vitest";
import { GET } from "./route";

const ORIGINAL = process.env.NEXT_PUBLIC_CONVEX_URL;

afterEach(() => {
  if (ORIGINAL == null) delete process.env.NEXT_PUBLIC_CONVEX_URL;
  else process.env.NEXT_PUBLIC_CONVEX_URL = ORIGINAL;
});

describe("GET /api/biotap/daily-stats", () => {
  it("falls back honestly when Convex is unconfigured", async () => {
    delete process.env.NEXT_PUBLIC_CONVEX_URL;
    const response = await GET(new Request("http://localhost/api/biotap/daily-stats?dateKey=2026-12-24&mode=daily"));
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      live: boolean;
      avgScore: null;
      totalPlayers: number;
      percentile: null;
      histogramBuckets: number[];
      reason: string;
    };
    expect(body).toMatchObject({
      live: false,
      avgScore: null,
      totalPlayers: 0,
      percentile: null,
      histogramBuckets: [],
      reason: "convex_unconfigured",
    });
  });

  it("rejects impossible dates and out-of-range scores", async () => {
    const badDate = await GET(new Request("http://localhost/api/biotap/daily-stats?dateKey=2026-13-40&mode=daily"));
    expect(badDate.status).toBe(400);
    const badScore = await GET(new Request("http://localhost/api/biotap/daily-stats?dateKey=2026-12-24&mode=daily&score=5000"));
    expect(badScore.status).toBe(400);
  });
});

