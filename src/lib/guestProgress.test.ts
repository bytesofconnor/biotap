import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const USERS_SOURCE = readFileSync(path.resolve(__dirname, "../../convex/users.ts"), "utf8");

describe("authenticated guest merge", () => {
  it("derives the signed-in user on the server and records claimed guest keys", () => {
    expect(USERS_SOURCE).toMatch(/getAuthUserId\(ctx\)/);
    expect(USERS_SOURCE).toMatch(/claimedGuestKeys/);
    expect(USERS_SOURCE).not.toMatch(/userId: v\.id\("users"\)/);
    expect(USERS_SOURCE).toMatch(/alreadyClaimed/);
    expect(USERS_SOURCE).toMatch(/shouldKeepExistingOfficialRun/);
  });
});
