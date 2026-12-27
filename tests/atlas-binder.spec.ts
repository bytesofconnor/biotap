import { expect, test, type Page } from "@playwright/test";

async function seed(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    window.localStorage.setItem(
      "biotap:v1:atlas",
      JSON.stringify([
        {
          speciesId: "snow-leopard",
          discoveredAt: "2026-12-22T12:00:00.000Z",
          bestPercent: 91,
          bestPoints: 91,
          timesSeen: 2,
          lastMode: "daily",
        },
      ]),
    );
  });
}

async function overflowWidth(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

test.describe("Atlas binder and life list", () => {
  test("binder view, card flip, and wild stamp stay usable on a phone", async ({ page }) => {
    await seed(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas");
    await expect(page.getByRole("heading", { name: "Field Atlas" })).toBeVisible();
    await page.getByTestId("atlas-view-binder").click();
    await expect(page.getByTestId("atlas-binder-view")).toBeVisible();
    await expect(page.getByTestId("binder-card-snow-leopard")).toBeVisible();
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);

    await page.getByTestId("binder-card-snow-leopard").click();
    const card = page.getByTestId("specimen-flip-card");
    await expect(card).toBeVisible();
    await expect(card).toHaveAttribute("data-flipped", "false");
    await page.getByTestId("specimen-flip-toggle").click();
    await expect(card).toHaveAttribute("data-flipped", "true");
    await page.getByTestId("life-stamp-wild").click();
    await expect(page.getByTestId("life-stamp-wild")).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("specimen-flip-toggle-back").click();
    await expect(page.getByTestId("specimen-life-stamp")).toContainText("WILD");
    await page.getByTestId("specimen-card-close").click();

    await page.getByTestId("atlas-view-life-list").click();
    await expect(page.getByTestId("atlas-life-list-view")).toBeVisible();
    await expect(page.getByTestId("binder-card-snow-leopard")).toBeVisible();
    await expect(page.getByTestId("open-bio-scanner")).toHaveAttribute("href", "/scan");
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);
  });

  test("binder view, card flip, and wild stamp stay usable on desktop", async ({ page }) => {
    await seed(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/atlas?view=binder");
    await expect(page.getByTestId("atlas-binder-view")).toBeVisible();
    await expect(page.getByTestId("binder-card-snow-leopard")).toBeVisible();
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);

    await page.getByTestId("binder-card-snow-leopard").click();
    await page.getByTestId("specimen-flip-toggle").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("specimen-flip-card")).toHaveAttribute("data-flipped", "true");
    await page.getByTestId("life-stamp-wild").click();
    await expect(page.getByTestId("life-stamp-wild")).toHaveAttribute("aria-pressed", "true");
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);
  });
});
