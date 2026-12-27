import { expect, test, type Page } from "@playwright/test";

const SPECIES_IDS = [
  "snow-leopard",
  "california-condor",
  "hoatzin",
  "keel-billed-toucan",
  "andean-cock-of-the-rock",
] as const;

const VIEWPORTS = [
  { name: "360", width: 360, height: 740 },
  { name: "390", width: 390, height: 844 },
  { name: "768", width: 768, height: 1024 },
  { name: "1280", width: 1280, height: 800 },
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

async function assertGoogleCard(page: Page) {
  const card = page.getByTestId("google-signin-card");
  await expect(card).toBeVisible();
  await expect(card.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  await expect(page.getByTestId("coming-soon-badge")).toHaveCount(0);
  await expect(page.getByText(/NEXT_PUBLIC_|OAuth|not configured|TODO/i)).toHaveCount(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
}

test.describe("Google sign-in and guest play", () => {
  for (const viewport of VIEWPORTS) {
    test(`groups stay usable without a Google blocker at ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/groups");
      await expect(page.getByRole("heading", { name: "Groups", exact: true })).toBeVisible();
      await expect(page.getByTestId("google-signin-coming-soon")).toHaveCount(0);
      await expect(page.getByTestId("coming-soon-badge")).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Create free group" })).toBeEnabled();
      const createCursor = await page
        .getByRole("button", { name: "Create free group" })
        .evaluate((el) => window.getComputedStyle(el).cursor);
      expect(createCursor).toBe("pointer");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);
    });

    test(`profile Account and Data offers Google sign-in at ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/profile");
      await expect(page.getByRole("heading", { name: "Account & Data" })).toBeVisible();
      await assertGoogleCard(page);
    });

    test(`scorecard Google card at ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await seedCompletedDaily(page);
      await page.goto("/play/daily");
      await expect(page.getByText("DAILY SCORE CARD")).toBeVisible();
      await assertGoogleCard(page);
      await expect(page.getByRole("button", { name: "Share score" })).toBeEnabled();
    });

    test(`profile stays guest-first at ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/profile");
      await expect(page.getByTestId("profile-identity-row")).toBeVisible();
      await assertGoogleCard(page);
      await expect(page.getByTestId("account-strip")).toHaveCount(0);
      await expect(page.getByTestId("merge-preview")).toHaveCount(0);
    });
  }

  test("guest play stays open across core modes", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    });
    const noSignInWall = page.getByRole("button", { name: /sign in to play|log in to continue/i });

    await page.goto("/play");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(noSignInWall).toHaveCount(0);

    await page.goto("/birds");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(noSignInWall).toHaveCount(0);

    await page.goto("/connections");
    await expect(page.getByRole("heading", { name: /BioConnections|Connections/i })).toBeVisible();
    await expect(noSignInWall).toHaveCount(0);

    await page.goto("/cousins");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(noSignInWall).toHaveCount(0);

    await page.goto("/transect");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(noSignInWall).toHaveCount(0);

    await page.goto("/atlas");
    await expect(page.getByRole("heading", { name: "Field Atlas" })).toBeVisible();
    await expect(noSignInWall).toHaveCount(0);

    await page.goto("/archive");
    await expect(page.locator("#main-content")).toBeVisible();
    await expect(noSignInWall).toHaveCount(0);

    await page.goto("/rankings");
    await expect(page.getByRole("heading", { name: "Rankings" })).toBeVisible();
    await expect(noSignInWall).toHaveCount(0);

    await page.goto("/groups");
    await expect(page.getByRole("button", { name: "Create free group" })).toBeEnabled();
    await expect(noSignInWall).toHaveCount(0);
  });
});
