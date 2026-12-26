import { afterEach, describe, expect, it } from "vitest";
import { GET } from "./route";

const ORIGINAL = process.env.NEXT_PUBLIC_CONVEX_URL;

afterEach(() => {
  if (ORIGINAL == null) delete process.env.NEXT_PUBLIC_CONVEX_URL;
  else process.env.NEXT_PUBLIC_CONVEX_URL = ORIGINAL;
});

describe("GET /api/biotap/species-stats", () => {
  it("falls back honestly when Convex is unconfigured", async () => {
    delete process.env.NEXT_PUBLIC_CONVEX_URL;
    const response = await GET(new Request("http://localhost/api/biotap/species-stats?speciesId=snow-leopard"));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      live: false,
      stats: [],
      reason: "convex_unconfigured",
    });
  });

  it("rejects malformed species ids", async () => {
    const response = await GET(new Request("http://localhost/api/biotap/species-stats?speciesId=Snow_Leopard"));
    expect(response.status).toBe(400);
  });
});
