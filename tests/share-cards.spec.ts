import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { connectionsPuzzleForDate } from "../src/domain/connections";
import { buildCousinsDaily, cousinsPuzzleNumber } from "../src/domain/cousinsOrTwins";
import { todayIso } from "../src/domain/daily";
import { selectDailyTransect } from "../src/domain/transect";

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

async function expectPng(response: { ok: () => boolean; status: () => number; headers: () => Record<string, string>; body: () => Promise<Buffer> }) {
  expect(response.status()).toBe(200);
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"] ?? "").toMatch(/image\/png/);
  const body = await response.body();
  expect(body.byteLength).toBeGreaterThan(800);
  expect(body.subarray(0, 4).equals(PNG_MAGIC)).toBe(true);
}

test.describe("share card PNG routes", () => {
  test("dossier and result cards return valid PNGs for every mode", async ({ request }) => {
    await expectPng(await request.get("/api/share-card/dossier"));
    await expectPng(
      await request.get(
        "/api/share-card/dossier?name=Naturalist%20%238F13&rank=Canopy%20Reader&realm=Nearctic&focus=Mammals&found=32&total=150&best=570&expeditions=3&streak=2&emblem=owl&pips=1,1,0,1,1,0,1",
      ),
    );
    await expectPng(await request.get("/api/share-card/dossier?found=nope&emblem=dragon&name="));

    for (const mode of ["daily", "birds", "archive", "connections", "cousins", "transect"] as const) {
      await expectPng(await request.get(`/api/share-card/result?mode=${mode}&n=18&score=570`));
    }
    await expectPng(await request.get("/api/share-card/result?mode=daily&km=not-a-number&score=abc"));
  });

  test("profile dossier preview and share sheet stay usable at 360px, 430px, and desktop", async ({ page }) => {
    for (const width of [360, 430, 1280] as const) {
      await page.setViewportSize({ width, height: width === 1280 ? 800 : 844 });
      await page.goto("/profile");
      const preview = page.getByTestId("profile-dossier-preview");
      await expect(preview).toBeVisible();
      const previewBox = await preview.boundingBox();
      expect(previewBox?.width ?? 0).toBeLessThanOrEqual(360);
      await page.getByTestId("profile-share-card").click();
      await expect(page.getByRole("heading", { name: "Share Field Dossier" })).toBeVisible();
      await expect(page.getByTestId("share-artifact-preview")).toBeVisible();
      await expect(page.getByTestId("share-artifact-share")).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      const blocking = axe.violations.filter((violation) =>
        ["serious", "critical", "moderate"].includes(violation.impact ?? ""),
      );
      expect(blocking, blocking.map((item) => item.id).join(", ")).toEqual([]);
      await page.getByTestId("share-artifact-close").click();
    }
  });

  test("mode result screens open spoiler-free PNG share sheets", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedCompletedModes(page);

    await page.goto("/cousins");
    await expect(page.getByTestId("cousins-scorecard")).toBeVisible();
    await page.getByTestId("cousins-share").click();
    await expect(page.getByRole("heading", { name: "Share Relatives dispatch" })).toBeVisible();
    await expect(page.getByTestId("share-artifact-preview")).toHaveAttribute("src", /mode=cousins/);
    await page.getByTestId("share-artifact-close").click();

    await page.goto("/connections");
    await expect(page.getByTestId("connections-result")).toBeVisible();
    await page.getByTestId("connections-share").click();
    await expect(page.getByRole("heading", { name: "Share BioConnections dispatch" })).toBeVisible();
    await expect(page.getByTestId("share-artifact-preview")).toHaveAttribute("src", /mode=connections/);
    await page.getByTestId("share-artifact-close").click();

    await page.goto("/transect");
    await expect(page.getByTestId("transect-summary")).toBeVisible();
    await page.getByTestId("transect-share").click();
    await expect(page.getByRole("heading", { name: "Share Transect dispatch" })).toBeVisible();
    await expect(page.getByTestId("share-artifact-preview")).toHaveAttribute("src", /mode=transect/);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});

async function seedCompletedModes(page: Page) {
  const date = todayIso();
  const cousins = buildCousinsDaily(date);
  const connections = connectionsPuzzleForDate(date);
  const transect = selectDailyTransect(date);
  await page.addInitScript(
    ({ dateKey, cousinsPairs, connectionsPuzzle, transectPuzzle, cousinsNumber }) => {
      window.localStorage.setItem("biotap:v1:tutorialDone", "1");
      window.localStorage.setItem("biotap:v1:cousinsRulesSeen", "1");
      window.localStorage.setItem(
        "biotap:v1:cousinsRuns",
        JSON.stringify([
          {
            date: dateKey,
            puzzleNumber: cousinsNumber,
            mode: "daily",
            pairIds: cousinsPairs.map((pair) => pair.id),
            guesses: cousinsPairs.map((pair) => ({ pairId: pair.id, choice: pair.answer, correct: true })),
            score: cousinsPairs.length,
            completedAt: new Date().toISOString(),
          },
        ]),
      );
      window.localStorage.setItem(
        "biotap:v1:connections",
        JSON.stringify({
          runs: {
            [dateKey]: {
              date: dateKey,
              puzzleId: connectionsPuzzle.id,
              selected: [],
              remaining: [],
              shuffleNonce: 0,
              solvedGroupIds: connectionsPuzzle.groups.map((group) => group.id),
              mistakes: 0,
              guesses: connectionsPuzzle.groups.map((group) => ({ speciesIds: [...group.speciesIds] })),
              status: "won",
              completedAt: new Date().toISOString(),
            },
          },
          streak: { current: 1, best: 1, lastWonDate: dateKey },
        }),
      );
      window.localStorage.setItem(
        "biotap:v1:transect",
        JSON.stringify({
          daily: {
            [dateKey]: {
              date: dateKey,
              mode: "daily",
              puzzleNumber: transectPuzzle.puzzleNumber,
              speciesIds: transectPuzzle.rounds.map((round) => round.speciesId),
              guesses: transectPuzzle.rounds.map((round) => ({
                speciesId: round.speciesId,
                meters: 0,
                score: 80,
                insideBand: true,
                distanceMeters: 0,
              })),
              totalScore: 400,
              completedAt: new Date().toISOString(),
            },
          },
          practice: null,
        }),
      );
    },
    {
      dateKey: date,
      cousinsPairs: cousins.map((pair) => ({ id: pair.id, answer: pair.answer })),
      connectionsPuzzle: {
        id: connections.id,
        groups: connections.groups.map((group) => ({ id: group.id, speciesIds: [...group.speciesIds] })),
      },
      transectPuzzle: {
        puzzleNumber: transect.puzzleNumber,
        rounds: transect.rounds.map((round) => ({ speciesId: round.speciesId })),
      },
      cousinsNumber: cousinsPuzzleNumber(date),
    },
  );
}
