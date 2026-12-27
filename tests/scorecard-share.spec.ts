import { expect, test, type Page } from "@playwright/test";

const SPECIES_IDS = [
  "snow-leopard",
  "california-condor",
  "hoatzin",
  "keel-billed-toucan",
  "andean-cock-of-the-rock",
] as const;

function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

async function seedCompletedDaily(page: Page) {
  const date = todayIso();
  await page.addInitScript(
    ({ dateKey, speciesIds }) => {
      window.localStorage.setItem("biotap:v1:tutorialDone", "1");
      window.localStorage.setItem(
        "biotap:v1:settings",
        JSON.stringify({
          muted: true,
          tapToConfirm: false,
          holdToPlace: false,
          dragGuardMs: 0,
          pinchGuardMs: 0,
          inertiaSensitivity: 0.7,
          startOnTodaysGlobe: false,
        }),
      );
      window.localStorage.setItem(
        "biotap:v1:runs",
        JSON.stringify([
          {
            id: "daily-done",
            date: dateKey,
            mode: "daily",
            puzzleNumber: 358,
            guesses: speciesIds.map((speciesId, index) => ({
              speciesId,
              tap: { lng: 0, lat: 0 },
              usedPhotoHint: false,
              distanceKm: 100,
              insideRange: false,
              tappedRealm: null,
              baseScore: [100, 82, 55, 20, 96][index],
              multiplier: 1,
              points: [100, 82, 55, 20, 96][index],
              percent: [100, 82, 55, 20, 96][index],
            })),
            totalScore: 364,
            maxScore: 1000,
            perfects: 2,
            completedAt: new Date().toISOString(),
          },
        ]),
      );
      window.localStorage.setItem(
        "biotap:v1:stats",
        JSON.stringify({
          streak: { current: 1, best: 1, lastCompletedDate: dateKey },
          totalRuns: 1,
          totalPerfects: 2,
          bestDailyScore: 364,
          birdsRuns: 0,
        }),
      );
    },
    { dateKey: date, speciesIds: [...SPECIES_IDS] },
  );
}

test.describe("scorecard text share", () => {
  test("mobile scorecard shares copyable text instead of a PNG file", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.setViewportSize({ width: 390, height: 844 });
    await seedCompletedDaily(page);
    await page.goto("/play/daily");

    await expect(page.getByText("DAILY SCORE CARD")).toBeVisible();
    const preview = page.getByTestId("share-text-preview");
    await expect(preview).toBeVisible();
    await expect(preview).toContainText("BioTap #358 · 364/1000");
    await expect(preview).toContainText("🟩🟨🟧⬛🟩");
    await expect(preview).toContainText("Streak 1 · Trail Scribe");
    await expect(preview).not.toContainText("Snow Leopard");

    const share = page.getByTestId("share-score");
    const copy = page.getByTestId("copy-score");
    await expect(share).toBeVisible();
    await expect(copy).toBeVisible();
    await expect(page.getByTestId("save-score-image")).toBeVisible();
    await expect(share).toHaveCSS("cursor", "pointer");
    await expect(copy).toHaveCSS("cursor", "pointer");

    const overflow = await preview.evaluate((node) => node.scrollWidth > node.clientWidth + 1);
    expect(overflow).toBe(false);

    await copy.click();
    await expect(copy).toHaveText("Copied!");
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toContain("BioTap #358 · 364/1000");
    expect(clipboard).not.toContain("Snow Leopard");
  });
});
