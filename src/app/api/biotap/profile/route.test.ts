import { describe, expect, it } from "vitest";
import { GET, POST } from "./route";

describe("profile API", () => {
  it("rejects malformed player keys", async () => {
    const badGet = await GET(new Request("http://localhost/api/biotap/profile?playerKey=bad%20key"));
    expect(badGet.status).toBe(400);

    const badPost = await POST(
      new Request("http://localhost/api/biotap/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerKey: "../etc/passwd", displayName: "Naturalist" }),
      }),
    );
    expect(badPost.status).toBe(400);
  });
});
