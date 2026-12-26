import { describe, expect, it } from "vitest";
import { parsePlayerKey } from "./playerKey";

describe("playerKey", () => {
  it("accepts generated local keys", () => {
    expect(parsePlayerKey("local-1")).toBe("local-1");
    expect(parsePlayerKey(" local-abc ")).toBe("local-abc");
  });

  it("rejects empty, oversized, and injection-shaped keys", () => {
    expect(parsePlayerKey("")).toBeNull();
    expect(parsePlayerKey("a".repeat(129))).toBeNull();
    expect(parsePlayerKey("player key")).toBeNull();
    expect(parsePlayerKey("<script>")).toBeNull();
    expect(parsePlayerKey("../etc/passwd")).toBeNull();
  });
});
