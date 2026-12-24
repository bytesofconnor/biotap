import { expect, test } from "@playwright/test";

async function seed(page: import("@playwright/test").Page) {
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
        specimens3d: false,
      }),
    );
  });
}

test("profile archive calendar opens a past day and play shows the archive banner", async ({ page }) => {
  await seed(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/profile", { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("archive-calendar")).toBeVisible();
  const unplayed = page.getByRole("button", { name: /unplayed past day/i }).first();
  await unplayed.click();
  await expect(page.getByTestId("archive-day-sheet")).toBeVisible();
  const play = page.getByTestId("archive-day-sheet").getByRole("link", { name: /Play .+ →/ });
  await expect(play).toBeVisible();
  await play.click();
  await expect(page.getByTestId("play-archive-banner")).toContainText("Archive");
});

test("out-of-range play dates show a friendly archive notice", async ({ page }) => {
  await seed(page);
  await page.goto("/play?date=2099-01-01", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: /still in the future/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Play Today's 5/i })).toBeVisible();
});
