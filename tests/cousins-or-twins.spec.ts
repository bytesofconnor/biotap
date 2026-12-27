import { expect, test, type Page } from "@playwright/test";
import { buildCousinsDaily } from "../src/domain/cousinsOrTwins";
import { todayIso } from "../src/domain/daily";

const VIEWPORTS = [
  { name: "360", width: 360, height: 740 },
  { name: "390", width: 390, height: 844 },
  { name: "1280", width: 1280, height: 800 },
] as const;

async function seedFresh(page: Page) {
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
    window.localStorage.removeItem("biotap:v1:cousinsRuns");
    window.localStorage.removeItem("biotap:v1:cousinsProgress");
    window.localStorage.setItem("biotap:v1:cousinsRulesSeen", "1");
  });
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  );
  expect(overflow).toBeFalsy();
}

async function assertButtonsUsePointer(page: Page) {
  const bad = await page.evaluate(() => {
    const issues: string[] = [];
    for (const el of document.querySelectorAll("button, a[href]")) {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (style.cursor !== "pointer") {
        const label = (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().slice(0, 48);
        issues.push(`${label}: ${style.cursor}`);
      }
    }
    return issues;
  });
  expect(bad).toEqual([]);
}

async function playDailyFive(page: Page) {
  const pairs = buildCousinsDaily(todayIso());
  for (let index = 0; index < pairs.length; index++) {
    const pair = pairs[index]!;
    await expect(page.getByTestId("cousins-hook")).toHaveText(pair.hook);
    await expect(page.getByTestId("cousins-stage")).toBeVisible();
    const choice = pair.answer === "cousins" ? "cousins-choice-cousins" : "cousins-choice-twins";
    await page.getByTestId(choice).click();
    await expect(page.getByTestId("cousins-reveal")).toBeVisible();
    await expect(page.getByTestId("cousins-next")).toBeVisible();
    await expect(page.getByTestId(`cousins-realm-${pair.leftId}`)).toBeVisible();
    await expect(page.getByTestId(`cousins-realm-${pair.rightId}`)).toBeVisible();
    await page.getByTestId("cousins-next").click();
  }
  await expect(page.getByTestId("cousins-scorecard")).toBeVisible();
  await expect(page.getByRole("heading", { name: /field calls/ })).toBeInViewport();
  await expect(page.getByTestId("cousins-share-preview")).toContainText("BioTap Cousins or Twins #");
  await expect(page.getByTestId("cousins-share-preview")).toContainText("5/5");
}

test.describe("Cousins or Twins face-off", () => {
  for (const viewport of VIEWPORTS) {
    test(`plays a Daily 5 at ${viewport.name}px without overflow or dead cursors`, async ({ page }) => {
      await seedFresh(page);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/cousins", { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("heading", { name: "Cousins or Twins?" })).toBeVisible();
      await expect(page.getByTestId("cousins-choice-cousins")).toBeVisible();
      await expect(page.getByTestId("cousins-choice-twins")).toBeVisible();

      const cousinsBox = await page.getByTestId("cousins-choice-cousins").boundingBox();
      const twinsBox = await page.getByTestId("cousins-choice-twins").boundingBox();
      expect(cousinsBox?.height ?? 0).toBeGreaterThanOrEqual(48);
      expect(twinsBox?.height ?? 0).toBeGreaterThanOrEqual(48);
      expect((cousinsBox?.y ?? 0) + (cousinsBox?.height ?? 0)).toBeLessThanOrEqual(viewport.height + 1);
      expect((twinsBox?.y ?? 0) + (twinsBox?.height ?? 0)).toBeLessThanOrEqual(viewport.height + 1);

      await assertNoHorizontalOverflow(page);
      await assertButtonsUsePointer(page);
      await playDailyFive(page);
      await assertNoHorizontalOverflow(page);
      await assertButtonsUsePointer(page);

      const stored = await page.evaluate(() => window.localStorage.getItem("biotap:v1:cousinsRuns"));
      expect(stored).toBeTruthy();
      expect(stored).toContain('"score":5');
    });
  }

  test("home and footer link into the face-off", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: /Cousins or Twins/ }).first().click();
    await expect(page).toHaveURL(/\/cousins/);
    await expect(page.getByRole("heading", { name: "Cousins or Twins?" })).toBeVisible();
  });
});
