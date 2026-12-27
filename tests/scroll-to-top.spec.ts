import { expect, test, type Page } from "@playwright/test";
import { connectionsPuzzleForDate } from "../src/domain/connections";
import { todayIso } from "../src/domain/daily";

async function seedFresh(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    window.localStorage.setItem("biotap:v1:cousinsRulesSeen", "1");
    window.localStorage.removeItem("biotap:v1:connections");
    window.localStorage.removeItem("biotap:v1:cousinsRuns");
    window.localStorage.removeItem("biotap:v1:cousinsProgress");
    window.localStorage.removeItem("biotap:v1:transect");
    window.localStorage.removeItem("biotap:v1:transectProgress");
  });
}

async function scrollToFooter(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(async () => page.evaluate(() => window.scrollY)).toBeGreaterThan(40);
}

test.describe("scroll to top on next game and round changes", () => {
  test("next daily mode from a finished connections grid returns to the top", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    const date = todayIso();
    const puzzle = connectionsPuzzleForDate(date);
    await page.addInitScript(
      ({ dateKey, puzzleId, groupIds, guesses }) => {
        window.localStorage.setItem(
          "biotap:v1:connections",
          JSON.stringify({
            runs: {
              [dateKey]: {
                date: dateKey,
                puzzleId,
                selected: [],
                remaining: [],
                shuffleNonce: 0,
                solvedGroupIds: groupIds,
                mistakes: 0,
                guesses,
                status: "won",
                completedAt: new Date().toISOString(),
              },
            },
            streak: { current: 1, best: 1, lastWonDate: dateKey },
          }),
        );
      },
      {
        dateKey: date,
        puzzleId: puzzle.id,
        groupIds: puzzle.groups.map((group) => group.id),
        guesses: puzzle.groups.map((group) => ({ speciesIds: [...group.speciesIds] })),
      },
    );
    await page.goto("/connections");
    await expect(page.getByTestId("connections-result")).toBeVisible();
    await scrollToFooter(page);
    await page.getByTestId("play-next-daily").click();
    await expect(page).toHaveURL(/\/cousins/);
    await expect.poll(async () => page.evaluate(() => window.scrollY)).toBeLessThan(8);
  });

  test("cousins next matchup and transect next species return to the top", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/cousins");
    await page.getByTestId("cousins-choice-cousins").click();
    await expect(page.getByTestId("cousins-next")).toBeVisible();
    await scrollToFooter(page);
    await page.getByTestId("cousins-next").click();
    await expect(page.getByTestId("cousins-choice-cousins")).toBeVisible();
    await expect.poll(async () => page.evaluate(() => window.scrollY)).toBeLessThan(8);

    await page.goto("/transect");
    await expect(page.getByTestId("earth-column")).toBeVisible();
    await page.getByTestId("transect-lock").click();
    await expect(page.getByTestId("transect-next")).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.getByTestId("transect-next").click();
    await expect(page.getByTestId("transect-lock")).toBeVisible();
    await expect.poll(async () => page.evaluate(() => window.scrollY)).toBeLessThan(8);
  });
});
