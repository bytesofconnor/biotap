import { expect, test, type Page } from "./biotap-test";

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
            puzzleNumber: 1,
            guesses: speciesIds.map((speciesId, index) => ({
              speciesId,
              tap: { lng: 0, lat: 0 },
              usedPhotoHint: false,
              distanceKm: 100,
              insideRange: false,
              tappedRealm: null,
              baseScore: 80,
              multiplier: index + 1,
              points: 80,
              percent: 80,
            })),
            totalScore: 640,
            maxScore: 1000,
            perfects: 0,
            completedAt: new Date().toISOString(),
          },
        ]),
      );
    },
    { dateKey: date, speciesIds: [...SPECIES_IDS] },
  );
}

async function assertScorecardStayClosed(page: Page) {
  await expect(page.getByText("DAILY SCORE CARD")).toBeVisible();
  const close = page.getByRole("button", { name: "Close Daily Score Card" });
  await expect(close).toBeVisible();
  const box = await close.boundingBox();
  expect(box).toBeTruthy();
  const viewport = page.viewportSize();
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual((viewport?.height ?? 0) + 1);

  await close.tap();
  await expect(page.getByText("DAILY SCORE CARD")).toHaveCount(0);
  await expect(page.getByTestId("completed-run-bar")).toBeVisible();
  await expect(page.getByText("DAILY SCORE CARD")).toHaveCount(0);
  await expect(page).toHaveURL(/\/play\/daily\/?$/);
  await expect(page.getByTestId("completed-run-bar")).toBeVisible();
  await expect(page.getByTestId("view-score-card")).toBeVisible();
  await expect(page.getByTestId("place-pin-cta")).toHaveCount(0);

  await page.getByTestId("view-score-card").tap();
  await expect(page.getByText("DAILY SCORE CARD")).toBeVisible();
}

test.describe("daily scorecard close", () => {
  test.describe("mobile", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("mobile tap closes the Daily scorecard and keeps it closed", async ({ page }) => {
      await seedCompletedDaily(page);
      await page.goto("/play/daily");
      await assertScorecardStayClosed(page);
    });
  });

  test.describe("short mobile", () => {
    test.use({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });

    test("short mobile viewport still exposes a reachable close button", async ({ page }) => {
      await seedCompletedDaily(page);
      await page.goto("/play/daily");
      await assertScorecardStayClosed(page);
    });
  });

  test("desktop close keeps the Daily scorecard closed", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await seedCompletedDaily(page);
    await page.goto("/play/daily");
    await expect(page.getByText("DAILY SCORE CARD")).toBeVisible();
    await page.getByRole("button", { name: "Close Daily Score Card" }).click();
    await expect(page.getByText("DAILY SCORE CARD")).toHaveCount(0);
    await expect(page.getByTestId("completed-run-bar")).toBeVisible();
    await expect(page.getByText("DAILY SCORE CARD")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await page.getByTestId("view-score-card").click();
    await expect(page.getByText("DAILY SCORE CARD")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByText("DAILY SCORE CARD")).toHaveCount(0);
    await expect(page.getByTestId("completed-run-bar")).toBeVisible();
    await expect(page.getByText("DAILY SCORE CARD")).toHaveCount(0);
  });
});
