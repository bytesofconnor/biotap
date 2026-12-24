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
});
