import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetBioScanRateLimitForTests } from "@/lib/bioScanRateLimit";

const TINY_JPEG =
  "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==";

async function loadRoute() {
  return import("./route");
}

function jsonRequest(body: unknown, ip = "203.0.113.10") {
  return new Request("http://localhost/api/bio-scan", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

describe("bio-scan API route", () => {
  const originalKey = process.env.AI_GATEWAY_API_KEY;
  const originalModel = process.env.BIOTAP_SCAN_MODEL;

  beforeEach(() => {
    resetBioScanRateLimitForTests();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  afterEach(() => {
    if (originalKey === undefined) delete process.env.AI_GATEWAY_API_KEY;
    else process.env.AI_GATEWAY_API_KEY = originalKey;
    if (originalModel === undefined) delete process.env.BIOTAP_SCAN_MODEL;
    else process.env.BIOTAP_SCAN_MODEL = originalModel;
    vi.unstubAllGlobals();
  });

  it("returns 503 with a helpful message when the gateway key is missing", async () => {
    delete process.env.AI_GATEWAY_API_KEY;
    const { POST } = await loadRoute();
    const response = await POST(jsonRequest({ imageBase64: TINY_JPEG, mimeType: "image/jpeg" }));
    expect(response.status).toBe(503);
    const body = (await response.json()) as { ok: boolean; code: string; error: string };
    expect(body.ok).toBe(false);
    expect(body.code).toBe("SCAN_UNAVAILABLE");
    expect(body.error).toMatch(/AI_GATEWAY_API_KEY/);
  });

  it("rejects unsupported MIME types", async () => {
    process.env.AI_GATEWAY_API_KEY = "test-key";
    const { POST } = await loadRoute();
    const response = await POST(jsonRequest({ imageBase64: TINY_JPEG, mimeType: "image/gif" }));
    expect(response.status).toBe(400);
  });

  it("matches a catalog species from a mocked gateway response", async () => {
    process.env.AI_GATEWAY_API_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  isWildlife: true,
                  primary: {
                    commonName: "Emperor Penguin",
                    scientificName: "Aptenodytes forsteri",
                    className: "Aves",
                    order: "Sphenisciformes",
                    family: "Spheniscidae",
                    confidence: 93,
                    keyFieldMarks: ["Golden ear patches"],
                    habitatNote: "Antarctic fast ice",
                  },
                  lookalikes: [
                    {
                      commonName: "King Penguin",
                      scientificName: "Aptenodytes patagonicus",
                      confidence: 18,
                      distinguishingMark: "Longer, more vivid orange ear patch",
                    },
                  ],
                }),
              },
            },
          ],
        }),
      ),
    );
    const { POST } = await loadRoute();
    const response = await POST(jsonRequest({ imageBase64: TINY_JPEG, mimeType: "image/jpeg" }, "203.0.113.11"));
    expect(response.status).toBe(200);
    const body = (await response.json()) as { matchedSpeciesSlug: string; lockReady: boolean };
    expect(body.matchedSpeciesSlug).toBe("emperor-penguin");
    expect(body.lockReady).toBe(true);
  });
});
