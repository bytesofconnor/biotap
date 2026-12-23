import { beforeEach, describe, expect, it } from "vitest";
import { todayIso } from "@/domain/daily";
import {
  clearPlaySession,
  loadPlaySession,
  PLAY_SESSION_KEY,
  savePlaySession,
  sessionFitsRounds,
  sessionMatches,
  type PlaySession,
} from "./playSession";

const sample: PlaySession = {
  date: "2026-12-23",
  mode: "daily",
  roundIndex: 2,
  guesses: [
    {
      speciesId: "whale-shark",
      tap: { lng: 120, lat: 10 },
      usedPhotoHint: false,
      distanceKm: 40,
      insideRange: true,
      tappedRealm: "Oceanic",
      baseScore: 90,
      multiplier: 1,
      points: 90,
      percent: 90,
    },
  ],
  pending: { lng: 10, lat: 0 },
  revealed: false,
  photoHint: false,
  deductionHints: 1,
  mobilePhase: "globe",
  runStarted: true,
};

describe("play session persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("round-trips mid-run progress including pin and hint state", () => {
    savePlaySession(sample);
    expect(loadPlaySession()).toEqual(sample);
  });

  it("keys Daily progress by the local calendar date, not UTC ISO", () => {
    const localEvening = new Date(2026, 11, 23, 23, 30, 0);
    const localKey = `${localEvening.getFullYear()}-${String(localEvening.getMonth() + 1).padStart(2, "0")}-${String(localEvening.getDate()).padStart(2, "0")}`;
    expect(todayIso(localEvening)).toBe(localKey);
    expect(todayIso(localEvening)).toBe("2026-12-23");
    savePlaySession({ ...sample, date: todayIso(localEvening) });
    expect(loadPlaySession()?.date).toBe("2026-12-23");
    const utcKey = localEvening.toISOString().slice(0, 10);
    if (utcKey !== localKey) {
      expect(sessionMatches(loadPlaySession(), { date: utcKey, mode: "daily" })).toBe(false);
    }
  });

  it("ignores corrupt payloads instead of throwing", () => {
    window.localStorage.setItem(PLAY_SESSION_KEY, "{not-json");
    expect(loadPlaySession()).toBeNull();
  });

  it("clears a finished run so /play can show the completed summary", () => {
    savePlaySession(sample);
    clearPlaySession();
    expect(loadPlaySession()).toBeNull();
  });

  it("rejects an in-progress Daily save whose species no longer match today's rounds", () => {
    const rounds = [
      { speciesId: "polar-bear" },
      { speciesId: "bald-eagle" },
      { speciesId: "snow-leopard" },
      { speciesId: "arctic-fox" },
      { speciesId: "axolotl" },
    ];
    expect(sessionFitsRounds(sample, rounds)).toBe(false);
    expect(
      sessionFitsRounds(
        {
          ...sample,
          guesses: [{ ...sample.guesses[0]!, speciesId: "polar-bear" }],
        },
        rounds,
      ),
    ).toBe(true);
    expect(sessionFitsRounds({ ...sample, guesses: [] }, rounds)).toBe(true);
  });
});
