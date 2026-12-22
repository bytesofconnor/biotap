import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("audio proxy allowlist", () => {
  it("rejects arbitrary URLs that are not in the verified manifest", async () => {
    const response = await GET(new Request("http://localhost/api/audio-proxy?url=https://evil.example/bird.mp3"));
    expect(response.status).toBe(400);
    const body = (await response.json()) as { error: string };
    expect(body.error).toMatch(/allowlisted/i);
  });

  it("rejects unknown species ids", async () => {
    const response = await GET(new Request("http://localhost/api/audio-proxy?speciesId=not-a-bird"));
    expect(response.status).toBe(400);
  });
});
