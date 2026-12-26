import { describe, expect, it } from "vitest";
import { nextConnectionsStreak } from "./connectionsStorage";

describe("connections streak", () => {
  it("starts, continues, and resets a daily win streak", () => {
    const start = nextConnectionsStreak({ current: 0, best: 0, lastWonDate: null }, "2026-12-26", true);
    expect(start).toEqual({ current: 1, best: 1, lastWonDate: "2026-12-26" });
    const continued = nextConnectionsStreak(start, "2026-12-27", true);
    expect(continued).toEqual({ current: 2, best: 2, lastWonDate: "2026-12-27" });
    const broken = nextConnectionsStreak(continued, "2026-12-29", true);
    expect(broken.current).toBe(1);
    expect(broken.best).toBe(2);
  });
});
