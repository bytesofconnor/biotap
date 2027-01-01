import { expect, test } from "./biotap-test";

async function seedFresh(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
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
  });
}

async function seedPopulated(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    window.localStorage.setItem("biotap:v1:displayName", "Canopy Reader");
    window.localStorage.setItem(
      "biotap:v1:runs",
      JSON.stringify([
        {
          id: "daily-wave20",
          date: "2026-12-22",
          mode: "daily",
          puzzleNumber: 356,
          guesses: [
            {
              speciesId: "snow-leopard",
              tap: { lng: 80, lat: 30 },
              usedPhotoHint: false,
              distanceKm: 42,
              insideRange: false,
              tappedRealm: "Palearctic",
              baseScore: 91,
              multiplier: 1,
              points: 91,
              percent: 91,
            },
          ],
          totalScore: 812,
          maxScore: 1000,
          perfects: 0,
          completedAt: "2026-12-22T12:00:00.000Z",
        },
      ]),
    );
    window.localStorage.setItem(
      "biotap:v1:atlas",
      JSON.stringify([
        {
          speciesId: "snow-leopard",
          discoveredAt: "2026-12-22T12:00:00.000Z",
          bestPercent: 91,
          bestPoints: 91,
          timesSeen: 1,
          lastMode: "daily",
        },
      ]),
    );
    window.localStorage.setItem(
      "biotap:v1:stats",
      JSON.stringify({
        streak: { current: 3, best: 5, lastCompletedDate: "2026-12-22" },
        totalRuns: 1,
        totalPerfects: 0,
        bestDailyScore: 812,
        birdsRuns: 0,
      }),
    );
  });
}

test.describe("Wave 20 profile, header, and atlas UX", () => {
  test("legacy /stats redirects to /profile after the service worker is active", async ({ page }) => {
    await seedFresh(page);
    await page.goto("/");
    await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller) || document.readyState === "complete");
    await page.goto("/stats");
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText("Career rank progress")).toBeVisible();
  });

  test("empty profile stays honest on mobile", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/profile");
    await expect(page.getByText("Career rank progress")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Naturalist");
    await expect(page.getByRole("button", { name: "Edit Field Dossier" })).toBeVisible();
    await expect(page.getByText("No plays yet").first()).toBeVisible();
    await expect(page.getByText("0/750").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy Summary" })).toBeVisible();
  });

  test("populated profile shows real local scores", async ({ page }) => {
    await seedPopulated(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/profile");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Canopy Reader");
    await expect(page.getByText("812").first()).toBeVisible();
    await expect(page.getByText("1/750").first()).toBeVisible();
    await expect(page.getByRole("img", { name: /Recent daily scores/ })).toBeVisible();
  });

  test("mobile header uses a Play pill and hamburger", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const play = page.getByTestId("header-play");
    await expect(play).toBeVisible();
    await expect
      .poll(async () => {
        const box = await play.boundingBox();
        return Boolean(box && box.width >= 44 && box.height >= 44);
      })
      .toBe(true);
    const playBox = await play.boundingBox();
    expect(playBox).toBeTruthy();
    expect(playBox!.height).toBeGreaterThanOrEqual(44);
    expect(playBox!.width).toBeGreaterThanOrEqual(44);
    const menu = page.getByRole("button", { name: "Open menu" });
    await expect(menu).toBeVisible();
    await expect(menu).not.toHaveText(/Menu/);
    const menuBox = await menu.boundingBox();
    expect(menuBox!.width).toBeGreaterThanOrEqual(40);
    expect(menuBox!.height).toBeGreaterThanOrEqual(40);
    await menu.click();
    await expect(page.getByRole("link", { name: "Profile" }).last()).toBeVisible();
  });

  test("atlas species close stays compact", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas?species=snow-leopard");
    const close = page.getByTestId("atlas-species-close");
    await expect(close).toBeVisible();
    const box = await close.boundingBox();
    expect(box).toBeTruthy();
    expect(box!.height).toBeLessThanOrEqual(48);
    expect(box!.width).toBeLessThanOrEqual(48);
  });

  test("atlas mobile globe keeps toggles and key below the canvas", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas");
    await page.locator("canvas").first().waitFor();
    await page.getByRole("button", { name: "Biogeographic Realms" }).click();
    await page.getByRole("button", { name: "Earth Forces" }).click();
    const stage = await page.getByTestId("atlas-globe-stage").boundingBox();
    const controls = await page.getByTestId("atlas-globe-controls").boundingBox();
    expect(stage && controls).toBeTruthy();
    expect(controls!.y).toBeGreaterThanOrEqual(stage!.y + stage!.height - 1);
    await page.getByRole("button", { name: /Key/ }).click();
    const key = await page.getByTestId("atlas-globe-key").boundingBox();
    expect(key).toBeTruthy();
    expect(key!.y).toBeGreaterThanOrEqual(controls!.y + controls!.height - 1);
    const attrib = await page.locator(".globe-attrib").boundingBox();
    if (attrib && key) {
      const overlap = !(
        key.x + key.width <= attrib.x ||
        attrib.x + attrib.width <= key.x ||
        key.y + key.height <= attrib.y ||
        attrib.y + attrib.height <= key.y
      );
      expect(overlap).toBeFalsy();
    }
  });
});
