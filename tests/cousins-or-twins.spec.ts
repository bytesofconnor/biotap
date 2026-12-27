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
    await expect(page.getByTestId("cousins-cladogram")).toBeVisible();
    await expect(page.getByText("Look closely, then make your field call")).toHaveCount(0);
    await expect(page.getByTestId("cousins-next")).toBeVisible();
    await expect(page.getByTestId(`cousins-realm-${pair.leftId}`)).toBeVisible();
    await expect(page.getByTestId(`cousins-realm-${pair.rightId}`)).toBeVisible();
    await page.getByTestId("cousins-next").click();
  }
  await expect(page.getByTestId("cousins-scorecard")).toBeVisible();
  await expect(page.getByRole("heading", { name: /field calls/ })).toBeInViewport();
  await expect(page.getByTestId("cousins-share-preview")).toContainText("BIOTAP · RELATIVES #");
  await expect(page.getByTestId("cousins-share-preview")).toContainText("5 / 5");
  await expect(page.getByTestId("cousins-share-preview")).toContainText("/cousins");
}

test.describe("Relatives or Lookalikes face-off", () => {
  for (const viewport of VIEWPORTS) {
    test(`plays a Daily 5 at ${viewport.name}px without overflow or dead cursors`, async ({ page }) => {
      await seedFresh(page);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/cousins", { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("heading", { name: "Relatives or Lookalikes?" })).toBeVisible();
      await expect(page.getByTestId("cousins-choice-cousins")).toBeVisible();
      await expect(page.getByTestId("cousins-choice-twins")).toBeVisible();
      await expect(page.getByTestId("cousins-choice-cousins")).toContainText("Close family · Inherited trait");
      await expect(page.getByTestId("cousins-choice-twins")).toContainText("Distant branches · Evolved separately");
      const cousinsBg = await page.getByTestId("cousins-choice-cousins").evaluate((el) => getComputedStyle(el).backgroundColor);
      const twinsBg = await page.getByTestId("cousins-choice-twins").evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(cousinsBg).toBe(twinsBg);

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
      const scorecard = await page.getByTestId("cousins-scorecard").boundingBox();
      expect((scorecard?.x ?? 0) + (scorecard?.width ?? 0)).toBeLessThanOrEqual(viewport.width + 1);

      const stored = await page.evaluate(() => window.localStorage.getItem("biotap:v1:cousinsRuns"));
      expect(stored).toBeTruthy();
      expect(stored).toContain('"score":5');
    });
  }

  test("explore full tree expands the verified ladder at 390px", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/cousins", { waitUntil: "domcontentloaded" });
    await page.getByTestId("cousins-choice-cousins").click();
    await expect(page.getByTestId("cousins-cladogram")).toBeVisible();
    await expect(page.getByTestId("cousins-full-tree")).toBeVisible();
    await expect(page.getByTestId("cousins-closeness")).toContainText("rungs shared");
    await expect(page.getByTestId("cousins-rung-phylum")).toContainText("Chordata");
    await expect(page.getByTestId("cousins-rung-species")).toBeVisible();
    const splitToggle = page.locator("[data-testid^='cousins-rung-toggle-'][aria-expanded='true']").first();
    await expect(splitToggle).toBeVisible();
    await expect(page.getByTestId("cousins-full-tree").getByText("Lineages split")).toBeVisible();
    await expect(page.locator("[data-testid^='taxon-trait-']").first()).toBeVisible();
    await page.getByTestId("cousins-rung-toggle-phylum").click();
    await expect(page.getByTestId("cousins-rung-toggle-phylum")).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByTestId("cousins-full-tree").getByText("Shared trunk")).toBeVisible();
    await expect(page.getByTestId("cousins-full-tree").getByTestId("taxon-trait-chordata")).toBeVisible();
    const chip = page.locator("[data-testid^='cousins-branch-']").first();
    if (await chip.count()) {
      const chipBox = await chip.boundingBox();
      expect(chipBox?.height ?? 0).toBeGreaterThanOrEqual(44);
      await chip.click();
      await expect(page.getByTestId("cousins-branch-peek")).toBeVisible();
      await expect(page.getByTestId("cousins-branch-peek")).toContainText("IUCN");
      await page.getByTestId("cousins-branch-peek-close").click();
    }
    await assertNoHorizontalOverflow(page);
    await assertButtonsUsePointer(page);
  });

  test("header help and spin both stay clear of names at 390 and 1280", async ({ page }) => {
    await seedFresh(page);
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 1280, height: 800 },
    ] as const) {
      await page.setViewportSize(viewport);
      await page.goto("/cousins", { waitUntil: "domcontentloaded" });
      const help = page.getByTestId("cousins-rules");
      const title = page.getByRole("heading", { name: "Relatives or Lookalikes?" });
      const progress = page.getByTestId("cousins-progress");
      await expect(help).toBeVisible();
      const helpBox = await help.boundingBox();
      const titleBox = await title.boundingBox();
      const progressBox = await progress.boundingBox();
      expect(helpBox && titleBox && progressBox).toBeTruthy();
      const helpMidX = (helpBox!.x + helpBox!.width / 2);
      const gapStart = titleBox!.x + titleBox!.width;
      const gapEnd = progressBox!.x;
      const floatsInMiddle = helpMidX > gapStart + 8 && helpMidX < gapEnd - 8 && helpBox!.y > titleBox!.y;
      expect(floatsInMiddle).toBeFalsy();

      await page.getByTestId("cousins-choice-cousins").click();
      await expect(page.getByTestId("cousins-reveal")).toBeVisible();
      const spin = page.getByTestId("cousins-spin-both");
      const strip = page.getByTestId("cousins-spin-strip");
      await expect(spin).toBeVisible();
      await expect(strip).toBeVisible();
      const spinBox = await spin.boundingBox();
      const stripBox = await strip.boundingBox();
      expect(spinBox && stripBox).toBeTruthy();
      expect(spinBox!.y).toBeGreaterThanOrEqual(stripBox!.y - 1);
      expect(spinBox!.y + spinBox!.height).toBeLessThanOrEqual(stripBox!.y + stripBox!.height + 1);
      const realms = page.locator("[data-testid^='cousins-realm-']");
      const realmCount = await realms.count();
      for (let i = 0; i < realmCount; i++) {
        const realmBox = await realms.nth(i).boundingBox();
        expect(realmBox).toBeTruthy();
        expect(spinBox!.y).toBeGreaterThanOrEqual(realmBox!.y + realmBox!.height - 1);
        const overlaps =
          spinBox!.x < realmBox!.x + realmBox!.width &&
          spinBox!.x + spinBox!.width > realmBox!.x &&
          spinBox!.y < realmBox!.y + realmBox!.height &&
          spinBox!.y + spinBox!.height > realmBox!.y;
        expect(overlaps).toBeFalsy();
      }
      const names = page.locator("[data-testid='cousins-stage'] p.font-serif");
      const nameCount = await names.count();
      for (let i = 0; i < nameCount; i++) {
        const nameBox = await names.nth(i).boundingBox();
        expect(nameBox).toBeTruthy();
        expect(spinBox!.y).toBeGreaterThanOrEqual(nameBox!.y + nameBox!.height - 1);
      }
      if (viewport.width >= 1280) {
        await expect(page.getByTestId("cousins-desktop-tree")).toBeVisible();
        await expect(page.getByTestId("cousins-node-inspector")).toBeVisible();
      }
      await assertNoHorizontalOverflow(page);
      await assertButtonsUsePointer(page);
    }
  });

  test("tablet 768px keeps the taxonomy reveal on screen", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto("/cousins", { waitUntil: "domcontentloaded" });
    await page.getByTestId("cousins-choice-cousins").click();
    await expect(page.getByTestId("cousins-cladogram")).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertButtonsUsePointer(page);
  });

  test("relatives alias redirects to the existing cousins route", async ({ page }) => {
    await seedFresh(page);
    await page.goto("/relatives", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/cousins/);
    await expect(page.getByRole("heading", { name: "Relatives or Lookalikes?" })).toBeVisible();
  });

  test("home and footer link into the face-off", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: /Relatives or Lookalikes/ }).first().click();
    await expect(page).toHaveURL(/\/cousins/);
    await expect(page.getByRole("heading", { name: "Relatives or Lookalikes?" })).toBeVisible();
  });
});
