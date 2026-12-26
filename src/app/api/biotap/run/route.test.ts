import { afterEach, describe, expect, it } from "vitest";
import { POST } from "./route";

const ORIGINAL = process.env.NEXT_PUBLIC_CONVEX_URL;

afterEach(() => {
  if (ORIGINAL == null) delete process.env.NEXT_PUBLIC_CONVEX_URL;
  else process.env.NEXT_PUBLIC_CONVEX_URL = ORIGINAL;
});

describe("POST /api/biotap/run", () => {
  it("stays local when Convex is unconfigured", async () => {
    delete process.env.NEXT_PUBLIC_CONVEX_URL;
    const response = await POST(
      new Request("http://localhost/api/biotap/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerKey: "local-1", run: { date: "2026-12-24" } }),
      }),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true, mode: "local" });
  });

  it("rejects malformed JSON and oversized bodies", async () => {
    const invalid = await POST(
      new Request("http://localhost/api/biotap/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{nope",
      }),
    );
    expect(invalid.status).toBe(400);

    const oversized = await POST(
      new Request("http://localhost/api/biotap/run", {
        method: "POST",
        headers: { "Content-Type": "application/json", "content-length": "999999" },
        body: JSON.stringify({ playerKey: "local-1" }),
      }),
    );
    expect(oversized.status).toBe(413);
  });

  it("rejects invalid player keys and out-of-bounds scores when Convex is configured", async () => {
    process.env.NEXT_PUBLIC_CONVEX_URL = "https://example.convex.cloud";
    const badKey = await POST(
      new Request("http://localhost/api/biotap/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerKey: "bad key",
          run: {
            date: "2026-12-24",
            mode: "daily",
            totalScore: 100,
            completedAt: "2026-12-24T12:00:00.000Z",
            guesses: Array.from({ length: 5 }, () => ({
              tap: { lat: 0, lng: 0 },
              points: 20,
              distanceKm: 10,
            })),
          },
        }),
      }),
    );
    expect(badKey.status).toBe(400);

    const badScore = await POST(
      new Request("http://localhost/api/biotap/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerKey: "local-1",
          run: {
            date: "2026-12-24",
            mode: "daily",
            totalScore: 9999,
            completedAt: "2026-12-24T12:00:00.000Z",
            guesses: Array.from({ length: 5 }, () => ({
              tap: { lat: 0, lng: 0 },
              points: 20,
              distanceKm: 10,
            })),
          },
        }),
      }),
    );
    expect(badScore.status).toBe(400);
  });
});

