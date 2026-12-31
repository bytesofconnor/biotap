import { describe, expect, it, vi } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import type { RunResult } from "@/domain/types";
import {
  LIVE_SITE_ORIGIN,
  formatProfileShareText,
  formatRunShareText,
  playShareUrl,
  sharePlainText,
  shareSquareForPercent,
} from "./shareText";

function guess(percent: number, speciesId: string) {
  return {
    speciesId,
    tap: { lng: 0, lat: 0 },
    usedPhotoHint: false,
    distanceKm: 0,
    insideRange: percent >= 95,
    tappedRealm: "Palearctic" as const,
    baseScore: percent,
    multiplier: 1,
    points: percent,
    percent,
  };
}

function run(partial: Partial<RunResult> & Pick<RunResult, "mode" | "guesses" | "totalScore">): RunResult {
  return {
    id: "run",
    date: "2026-12-22",
    puzzleNumber: 356,
    maxScore: 1000,
    perfects: 0,
    completedAt: "2026-12-22T00:00:00.000Z",
    ...partial,
  };
}

describe("share squares", () => {
  it("maps Wallacea score tones onto Wordle-style squares", () => {
    expect(shareSquareForPercent(100)).toBe("🟩");
    expect(shareSquareForPercent(95)).toBe("🟩");
    expect(shareSquareForPercent(94)).toBe("🟨");
    expect(shareSquareForPercent(70)).toBe("🟨");
    expect(shareSquareForPercent(69)).toBe("🟧");
    expect(shareSquareForPercent(35)).toBe("🟧");
    expect(shareSquareForPercent(34)).toBe("⬛");
    expect(shareSquareForPercent(0)).toBe("⬛");
  });
});

describe("run share text", () => {
  const speciesIds = SPECIES_CATALOG.slice(0, 5).map((species) => species.id);
  const percents = [100, 82, 55, 20, 96];
  const guesses = percents.map((percent, index) => guess(percent, speciesIds[index]!));

  it("formats a compact Daily 5 card with streak, rank, and play link", () => {
    const text = formatRunShareText(
      run({ mode: "daily", guesses, totalScore: 364, puzzleNumber: 358 }),
      { streak: 1, origin: LIVE_SITE_ORIGIN },
    );
    expect(text).toBe(
      [
        "WALLACEA · DAILY #358",
        "364 / 1,000",
        "🟢 0.0 km  🟢 0.0 km  🟢 0.0 km",
        "🟢 0.0 km  🟢 0.0 km",
        "Trail Scribe · 1-day streak",
        "Can you read the planet better?",
        `${LIVE_SITE_ORIGIN}/play/daily`,
      ].join("\n"),
    );
  });

  it("labels Birds mode and links to the birds puzzle", () => {
    const text = formatRunShareText(
      run({ mode: "birds", guesses, totalScore: 720, puzzleNumber: 358 }),
      { streak: 4, origin: LIVE_SITE_ORIGIN },
    );
    expect(text).toContain("WALLACEA · BIRDS #358");
    expect(text).toContain("720 / 1,000");
    expect(text).toContain("Habitat Reader · 4-day streak");
    expect(text).toContain(`${LIVE_SITE_ORIGIN}/birds`);
  });

  it("labels an archive past day and links to that date", () => {
    const text = formatRunShareText(
      run({
        mode: "archive",
        date: "2026-12-19",
        guesses,
        totalScore: 510,
        puzzleNumber: 353,
      }),
      { streak: 0, origin: LIVE_SITE_ORIGIN },
    );
    expect(text).toBe(
      [
        "WALLACEA · ARCHIVE #353",
        "510 / 1,000",
        "🟢 0.0 km  🟢 0.0 km  🟢 0.0 km",
        "🟢 0.0 km  🟢 0.0 km",
        "Ridge Scout",
        "Can you read the planet better?",
        `${LIVE_SITE_ORIGIN}/play/daily?date=2026-12-19`,
      ].join("\n"),
    );
  });

  it("omits streak when the player has none", () => {
    const text = formatRunShareText(run({ mode: "daily", guesses, totalScore: 364 }), {
      streak: 0,
      origin: LIVE_SITE_ORIGIN,
    });
    expect(text).toContain("\nTrail Scribe\n");
    expect(text).not.toMatch(/Streak/);
  });

  it("adds a spoiler-free Instinct Seal when Beat 2 was answered", () => {
    const withInstinct = guesses.map((item, index) => ({
      ...item,
      whyHereOutcome: (["correct", "wrong", "correct", "skipped", "correct"] as const)[index],
    }));
    const text = formatRunShareText(
      run({ mode: "daily", guesses: withInstinct, totalScore: 364, puzzleNumber: 358 }),
      { streak: 1, origin: LIVE_SITE_ORIGIN },
    );
    expect(text.split("\n")[1]).toBe("364 / 1,000 · Instinct 3/5");
    expect(text).not.toMatch(/Snow Leopard|rainforest|sea ice/i);
  });

  it("omits Instinct when Beat 2 was skipped on every round", () => {
    const skipped = guesses.map((item) => ({ ...item, whyHereOutcome: "skipped" as const }));
    const text = formatRunShareText(run({ mode: "daily", guesses: skipped, totalScore: 364 }), {
      origin: LIVE_SITE_ORIGIN,
    });
    expect(text).not.toMatch(/Instinct/);
  });

  it("stays spoiler-free and never names species", () => {
    const text = formatRunShareText(run({ mode: "daily", guesses, totalScore: 364 }), {
      streak: 1,
      origin: LIVE_SITE_ORIGIN,
    });
    for (const species of SPECIES_CATALOG.slice(0, 5)) {
      expect(text).not.toContain(species.commonName);
      expect(text).not.toContain(species.binomial);
      expect(text).not.toContain(species.id);
    }
    expect(text).not.toMatch(/\d{2,3}[🎯🌿🧭🗺️]/);
  });

  it("builds play URLs from the live origin", () => {
    expect(playShareUrl("daily", "2026-12-22", LIVE_SITE_ORIGIN)).toBe(`${LIVE_SITE_ORIGIN}/play/daily`);
    expect(playShareUrl("birds", "2026-12-22", LIVE_SITE_ORIGIN)).toBe(`${LIVE_SITE_ORIGIN}/birds`);
    expect(playShareUrl("archive", "2026-12-19", LIVE_SITE_ORIGIN)).toBe(
      `${LIVE_SITE_ORIGIN}/play/daily?date=2026-12-19`,
    );
  });
});

describe("profile share text", () => {
  it("keeps the field-card summary and adds a play link", () => {
    const text = formatProfileShareText({
      displayName: "Ridge",
      rankTitle: "Trail Scribe",
      currentStreak: 0,
      longestStreak: 0,
      bestDaily: "—",
      speciesFound: 0,
      speciesTotal: 347,
      strongestRealm: "None yet",
      origin: LIVE_SITE_ORIGIN,
    });
    expect(text).toContain("WALLACEA · FIELD DOSSIER");
    expect(text).toContain("Ridge");
    expect(text).toContain("Rank: Trail Scribe");
    expect(text).toContain("Species: 0 / 347");
    expect(text).toContain("Best Daily: —");
    expect(text).toContain(`${LIVE_SITE_ORIGIN}/play`);
    expect(text).not.toMatch(/snow-leopard|Snow Leopard/i);
  });
});

describe("sharePlainText", () => {
  it("shares text only and never attaches files", async () => {
    const share = vi.fn(async (data?: ShareData) => data);
    Object.defineProperty(navigator, "share", { configurable: true, value: share });
    await expect(sharePlainText("Wallacea #1 · 100/1000")).resolves.toBe("shared");
    expect(share).toHaveBeenCalledTimes(1);
    expect(share).toHaveBeenCalledWith({ text: "Wallacea #1 · 100/1000" });
    const payload = share.mock.calls[0]?.[0];
    expect(payload).toEqual({ text: "Wallacea #1 · 100/1000" });
    expect(payload).not.toHaveProperty("files");
    expect(payload).not.toHaveProperty("url");
  });
});
