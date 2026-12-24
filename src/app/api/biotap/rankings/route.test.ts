import { afterEach, describe, expect, it } from "vitest";
import { GET } from "./route";

const ORIGINAL = process.env.NEXT_PUBLIC_CONVEX_URL;

afterEach(() => {
  if (ORIGINAL == null) delete process.env.NEXT_PUBLIC_CONVEX_URL;
  else process.env.NEXT_PUBLIC_CONVEX_URL = ORIGINAL;
});

describe("GET /api/biotap/rankings", () => {
  it("rejects invalid query params", async () => {
    const response = await GET(new Request("http://localhost/api/biotap/rankings?mode=endless"));
    expect(response.status).toBe(400);
  });

  it("returns an honest unconfigured payload with no fabricated rows", async () => {
    delete process.env.NEXT_PUBLIC_CONVEX_URL;
    const response = await GET(new Request("http://localhost/api/biotap/rankings?scope=individuals&period=day"));
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      live: boolean;
      reason: string;
      rows: unknown[];
      totalRanked: number;
      percentilePublished: boolean;
    };
    expect(body.live).toBe(false);
    expect(body.reason).toBe("convex_unconfigured");
    expect(body.rows).toEqual([]);
    expect(body.totalRanked).toBe(0);
    expect(body.percentilePublished).toBe(false);
  });
});
