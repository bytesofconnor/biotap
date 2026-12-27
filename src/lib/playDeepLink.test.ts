import { describe, expect, it } from "vitest";
import { isPlayGameDeepLink, playDailyHref } from "./playDeepLink";

describe("play deep links", () => {
  it("treats archive, mode, pack, specimen, challenge, and replay queries as Daily 5 game links", () => {
    expect(isPlayGameDeepLink({})).toBe(false);
    expect(isPlayGameDeepLink({ date: "2026-12-20" })).toBe(true);
    expect(isPlayGameDeepLink({ mode: "birds" })).toBe(true);
    expect(isPlayGameDeepLink({ pack: "desert-rain-shadow" })).toBe(true);
    expect(isPlayGameDeepLink({ specimen: "snow-leopard" })).toBe(true);
    expect(isPlayGameDeepLink({ challenge: "abc" })).toBe(true);
    expect(isPlayGameDeepLink({ replay: "1" })).toBe(true);
    expect(isPlayGameDeepLink(new URLSearchParams("pin=miss"))).toBe(true);
  });

  it("builds canonical Daily 5 hrefs", () => {
    expect(playDailyHref()).toBe("/play/daily");
    expect(playDailyHref({ date: "2026-12-20" })).toBe("/play/daily?date=2026-12-20");
  });
});
