import { beforeEach, describe, expect, it } from "vitest";
import {
  clearAccountScopedLocalState,
  clearConvexAuthBrowserState,
  displayNameContainsTag,
  formatFieldModeDate,
} from "./authSession";
import { getPlayerKey, loadDisplayName, loadRuns, loadSettings, saveDisplayName, saveRuns, saveSettings } from "./storage";

describe("auth session reset", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("formats field-mode dates without ISO noise", () => {
    expect(formatFieldModeDate("2026-12-27")).toBe("Dec 27");
  });

  it("detects a duplicated naturalist tag inside the display name", () => {
    expect(displayNameContainsTag("Naturalist #8F13", "8F13")).toBe(true);
    expect(displayNameContainsTag("Connor Barrett", "8F13")).toBe(false);
  });

  it("clears account progress, keeps device prefs, and mints a fresh guest key", () => {
    window.localStorage.setItem("biotap:v1:player", "local-signed-in-user");
    saveDisplayName("Connor Barrett");
    saveRuns([
      {
        id: "daily-1",
        date: "2026-12-27",
        mode: "daily",
        puzzleNumber: 1,
        guesses: [],
        totalScore: 812,
        maxScore: 1000,
        perfects: 0,
        completedAt: "2026-12-27T12:00:00.000Z",
      },
    ]);
    saveSettings({
      muted: true,
      tapToConfirm: false,
      holdToPlace: false,
      dragGuardMs: 0,
      pinchGuardMs: 0,
      inertiaSensitivity: 0.7,
      startOnTodaysGlobe: false,
      specimens3d: true,
    });
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    window.localStorage.setItem("biotap:v1:atlas", "[]");
    window.localStorage.setItem("biotap_life_list_v1", "[]");
    window.localStorage.setItem("biotap.packs.stats.v1", "{}");
    window.localStorage.setItem("biotap.latLines", "1");
    window.sessionStorage.setItem("biotap:v1:playSession", "{}");

    const previousKey = getPlayerKey();
    clearAccountScopedLocalState();

    expect(loadRuns()).toEqual([]);
    expect(loadDisplayName()).toBe("Naturalist");
    expect(window.localStorage.getItem("biotap:v1:atlas")).toBeNull();
    expect(window.localStorage.getItem("biotap_life_list_v1")).toBeNull();
    expect(window.localStorage.getItem("biotap.packs.stats.v1")).toBeNull();
    expect(window.localStorage.getItem("biotap.latLines")).toBe("1");
    expect(window.localStorage.getItem("biotap:v1:tutorialDone")).toBe("1");
    expect(loadSettings().muted).toBe(true);
    expect(window.sessionStorage.getItem("biotap:v1:playSession")).toBeNull();
    expect(getPlayerKey()).not.toBe(previousKey);
    expect(getPlayerKey().startsWith("local-")).toBe(true);
  });

  it("removes leftover Convex Auth browser tokens", () => {
    window.localStorage.setItem("__convexAuthJWT_httpsflexiblealligator399convexcloud", "token");
    window.localStorage.setItem("__convexAuthRefreshToken_httpsflexiblealligator399convexcloud", "refresh");
    clearConvexAuthBrowserState();
    expect(window.localStorage.getItem("__convexAuthJWT_httpsflexiblealligator399convexcloud")).toBeNull();
    expect(window.localStorage.getItem("__convexAuthRefreshToken_httpsflexiblealligator399convexcloud")).toBeNull();
  });
});
