import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mutation = vi.fn();
const query = vi.fn();

vi.mock("convex/browser", () => ({
  ConvexHttpClient: class {
    mutation = mutation;
    query = query;
    setAuth = () => undefined;
  },
}));

const validEntry = {
  speciesId: "snow-leopard",
  discoveredAt: "2026-12-22T12:00:00.000Z",
  bestPercent: 92,
  bestPoints: 92,
  timesSeen: 1,
  lastMode: "daily",
};

async function loadRoute() {
  return import("./route");
}

describe("atlas API route", () => {
  const originalUrl = process.env.NEXT_PUBLIC_CONVEX_URL;

  beforeEach(() => {
    mutation.mockReset();
    query.mockReset();
    vi.resetModules();
  });

  afterEach(() => {
    if (originalUrl === undefined) delete process.env.NEXT_PUBLIC_CONVEX_URL;
    else process.env.NEXT_PUBLIC_CONVEX_URL = originalUrl;
  });

  it("falls back to local mode when Convex is unset", async () => {
    delete process.env.NEXT_PUBLIC_CONVEX_URL;
    const { GET, POST } = await loadRoute();

    const post = await POST(
      new Request("http://localhost/api/biotap/atlas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerKey: "local-player", entry: validEntry }),
      }),
    );
    expect(post.status).toBe(200);
    expect(await post.json()).toEqual({ ok: true, mode: "local" });

    const get = await GET(new Request("http://localhost/api/biotap/atlas?playerKey=local-player"));
    expect(get.status).toBe(200);
    expect(await get.json()).toEqual({ ok: true, mode: "local", entries: [] });
    expect(mutation).not.toHaveBeenCalled();
    expect(query).not.toHaveBeenCalled();
  });

  it("rejects invalid writes without echoing internals", async () => {
    process.env.NEXT_PUBLIC_CONVEX_URL = "https://example.convex.cloud";
    const { POST } = await loadRoute();

    const response = await POST(
      new Request("http://localhost/api/biotap/atlas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerKey: "local-player",
          entry: { ...validEntry, bestPercent: 140, speciesId: "" },
        }),
      }),
    );
    expect(response.status).toBe(400);
    const body = (await response.json()) as { ok: boolean; error: string };
    expect(body).toEqual({ ok: false, error: "Invalid atlas payload" });
    expect(JSON.stringify(body)).not.toMatch(/convex|secret|stack/i);
    expect(mutation).not.toHaveBeenCalled();
  });

  it("upserts a valid atlas entry through Convex", async () => {
    process.env.NEXT_PUBLIC_CONVEX_URL = "https://example.convex.cloud";
    mutation.mockResolvedValue("atlas-id");
    const { POST } = await loadRoute();

    const response = await POST(
      new Request("http://localhost/api/biotap/atlas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerKey: "local-player-1", entry: validEntry }),
      }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, mode: "convex" });
    expect(mutation).toHaveBeenCalledTimes(1);
    expect(mutation.mock.calls[0]?.[1]).toEqual({
      playerKey: "local-player-1",
      speciesId: "snow-leopard",
      discoveredAt: validEntry.discoveredAt,
      bestPercent: 92,
      bestPoints: 92,
      timesSeen: 1,
      lastMode: "daily",
    });
  });

  it("maps pack discoveries onto a Convex lastMode", async () => {
    process.env.NEXT_PUBLIC_CONVEX_URL = "https://example.convex.cloud";
    mutation.mockResolvedValue("atlas-id");
    const { POST } = await loadRoute();

    const response = await POST(
      new Request("http://localhost/api/biotap/atlas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerKey: "local-player-1",
          entry: { ...validEntry, lastMode: "pack" },
        }),
      }),
    );
    expect(response.status).toBe(200);
    expect(mutation.mock.calls[0]?.[1]).toMatchObject({ lastMode: "endless" });
  });

  it("lists discovered entries for a player", async () => {
    process.env.NEXT_PUBLIC_CONVEX_URL = "https://example.convex.cloud";
    query.mockResolvedValue([
      {
        _id: "hidden",
        speciesId: "snow-leopard",
        discoveredAt: validEntry.discoveredAt,
        bestPercent: 92,
        bestPoints: 92,
        timesSeen: 2,
        lastMode: "daily",
      },
    ]);
    const { GET } = await loadRoute();

    const response = await GET(
      new Request("http://localhost/api/biotap/atlas?playerKey=local-player-1"),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      ok: true,
      mode: "convex",
      entries: [
        {
          speciesId: "snow-leopard",
          discoveredAt: validEntry.discoveredAt,
          bestPercent: 92,
          bestPoints: 92,
          timesSeen: 2,
          lastMode: "daily",
        },
      ],
    });
  });

  it("hides Convex failures behind a generic error", async () => {
    process.env.NEXT_PUBLIC_CONVEX_URL = "https://example.convex.cloud";
    mutation.mockRejectedValue(new Error("CONVEX_DEPLOY_KEY=super-secret"));
    const { POST } = await loadRoute();

    const response = await POST(
      new Request("http://localhost/api/biotap/atlas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerKey: "local-player-1", entry: validEntry }),
      }),
    );
    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body).toEqual({ ok: false, error: "Atlas sync unavailable" });
    expect(JSON.stringify(body)).not.toContain("super-secret");
  });
});
