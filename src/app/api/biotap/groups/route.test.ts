import { describe, expect, it } from "vitest";
import { GET, POST } from "./route";

describe("groups API", () => {
  it("rejects malformed player keys and invite codes", async () => {
    const badKey = await GET(new Request("http://localhost/api/biotap/groups?playerKey=bad%20key"));
    expect(badKey.status).toBe(400);

    const badCode = await GET(new Request("http://localhost/api/biotap/groups?code=!!!!!!!!"));
    expect(badCode.status).toBe(400);

    const badPost = await POST(
      new Request("http://localhost/api/biotap/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", playerKey: "<script>", name: "Field Crew" }),
      }),
    );
    expect(badPost.status).toBe(400);
  });
});
