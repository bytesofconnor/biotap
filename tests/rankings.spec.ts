import { expect, test, type Page } from "@playwright/test";

const VIEWPORTS = [
  { name: "360", width: 360, height: 740 },
  { name: "390", width: 390, height: 844 },
  { name: "desktop", width: 1440, height: 900 },
] as const;

async function seedPersonalHistory(page: Page) {
  await page.addInitScript(() => {
    const utcKey = (offsetDays: number) => {
      const date = new Date();
      date.setUTCDate(date.getUTCDate() - offsetDays);
      return date.toISOString().slice(0, 10);
    };
    const guesses = Array.from({ length: 5 }, (_, index) => ({
      speciesId: `species-${index}`,
      tap: { lng: 12, lat: 4 },
      usedPhotoHint: false,
      distanceKm: 20,
      insideRange: index === 0,
      tappedRealm: "Afrotropical",
      baseScore: 80,
      multiplier: 1,
      points: index === 0 ? 100 : 80,
      percent: index === 0 ? 100 : 80,
    }));
    const scores = [820, 860, 910];
    const runs = scores.map((totalScore, index) => {
      const date = utcKey(2 - index);
      return {
        id: `run-${index + 1}`,
        date,
        mode: "daily",
        puzzleNumber: 356 + index,
        guesses,
        totalScore,
        maxScore: 1000,
        perfects: 1,
        completedAt: `${date}T15:00:00.000Z`,
      };
    });
    window.localStorage.setItem("biotap:v1:runs", JSON.stringify(runs));
    window.localStorage.setItem("biotap:v1:displayName", "Field Tester");
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
  });
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(overflow).toBe(false);
}

async function assertPointerCursor(page: Page, selector: string) {
  const cursor = await page.locator(selector).first().evaluate((el) => getComputedStyle(el).cursor);
  expect(cursor).toBe("pointer");
}

test.describe("field scientist rankings", () => {
  for (const viewport of VIEWPORTS) {
    test(`rankings controls and honest offline state at ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await seedPersonalHistory(page);
      await page.goto("/rankings");

      await expect(page.getByRole("heading", { name: "Rankings" })).toBeVisible();
      await expect(page.getByTestId("rankings-scope")).toHaveAttribute("role", "tablist");
      await expect(page.getByRole("tab", { name: "Individuals" })).toHaveAttribute("aria-selected", "true");
      await expect(page.getByTestId("rankings-offline")).toBeVisible();
      await expect(page.getByTestId("rankings-personal-history")).toContainText("910 points");
      await expect(page.getByTestId("rankings-trend-chart")).toBeVisible();
      await expect(page.getByText(/invented/i)).toBeVisible();

      await page.getByRole("tab", { name: "Groups" }).click();
      await expect(page.getByRole("tab", { name: "Groups" })).toHaveAttribute("aria-selected", "true");
      await expect(page.getByTestId("rankings-offline")).toContainText("Group ladders");

      await page.getByRole("tab", { name: "Individuals" }).click();
      await page.getByRole("tab", { name: "Month" }).click();
      await expect(page.getByRole("tab", { name: "Month" })).toHaveAttribute("aria-selected", "true");
      await page.getByRole("tab", { name: "All-Time" }).click();
      await expect(page.getByTestId("rankings-sort")).toBeVisible();
      await expect(page.getByTestId("rankings-personal-history")).toContainText("2590 points");
      await page.getByRole("tab", { name: "Birds" }).click();
      await expect(page.getByRole("tab", { name: "Birds" })).toHaveAttribute("aria-selected", "true");
      await page.getByRole("tab", { name: "Daily 5" }).click();
      await page.getByRole("tab", { name: "Day" }).click();

      await assertPointerCursor(page, "[role='tab']");
      await assertNoHorizontalOverflow(page);
    });
  }
});
