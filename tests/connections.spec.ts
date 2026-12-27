import { expect, test, type Page } from "@playwright/test";
import { connectionsPuzzleForDate } from "../src/domain/connections";
import { todayIso } from "../src/domain/daily";

const VIEWPORTS = [
  { name: "360", width: 360, height: 780 },
  { name: "390", width: 390, height: 844 },
  { name: "390-chrome", width: 390, height: 680 },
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
    window.localStorage.removeItem("biotap:v1:connections");
  });
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBeFalsy();
}

async function assertPointerAndFit(page: Page) {
  const issues = await page.evaluate(() => {
    const problems: string[] = [];
    const visible = (el: Element) => {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };
    for (const el of document.querySelectorAll("button, a[href]")) {
      if (!visible(el)) continue;
      if (el.matches("button:disabled")) continue;
      if (window.getComputedStyle(el).cursor !== "pointer") {
        problems.push(`cursor ${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40)}`);
      }
      if (el.scrollWidth > el.clientWidth + 2) {
        problems.push(`clipped ${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40)}`);
      }
    }
    for (const name of document.querySelectorAll(".connections-tile-name")) {
      const text = (name.textContent || "").trim();
      if (name.scrollWidth > name.clientWidth + 2) {
        problems.push(`name overflow ${text}`);
      }
    }
    return problems;
  });
  expect(issues).toEqual([]);
}

async function selectSpecies(page: Page, ids: readonly string[]) {
  for (const id of ids) {
    await page.getByTestId(`connections-tile-${id}`).click();
  }
}

test.describe("BioConnections daily grid", () => {
  for (const viewport of VIEWPORTS) {
    test(`plays, solves, and stays tappable at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await seedFresh(page);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/connections");
      await expect(page.getByRole("heading", { name: "BioConnections" })).toBeVisible();
      await expect(page.getByTestId("connections-grid").locator("button")).toHaveCount(9);
      await expect(page.locator("[data-testid='connections-grid'] img")).toHaveCount(0);
      await expect(page.locator("[data-testid='connections-grid'] canvas")).toHaveCount(0);
      await expect(page.getByText("Find three groups of three.")).toBeVisible();

      const tileBox = await page.getByTestId("connections-grid").locator("button").first().boundingBox();
      expect(tileBox?.width ?? 0).toBeGreaterThan(88);
      expect(tileBox?.height ?? 0).toBeGreaterThan(96);

      if (viewport.height <= 680) {
        const submitBox = await page.getByTestId("connections-submit").boundingBox();
        expect((submitBox?.y ?? 0) + (submitBox?.height ?? 0)).toBeLessThanOrEqual(viewport.height + 1);
      }

      const puzzle = connectionsPuzzleForDate(todayIso());
      const easy = puzzle.groups[0]!;
      const mid = puzzle.groups[1]!;
      const hard = puzzle.groups[2]!;

      await selectSpecies(page, [easy.speciesIds[0], easy.speciesIds[1], mid.speciesIds[0]]);
      await page.getByTestId("connections-submit").click();
      await expect(page.getByTestId("connections-toast")).toHaveText("One away!");
      await expect(page.getByLabel("2 mistakes remaining")).toBeVisible();

      await page.getByTestId("connections-deselect").click();
      await selectSpecies(page, [easy.speciesIds[0], mid.speciesIds[0], hard.speciesIds[0]]);
      await page.getByTestId("connections-submit").click();
      await expect(page.getByTestId("connections-toast")).toHaveText("Not a group");
      await expect(page.getByLabel("1 mistake remaining")).toBeVisible();

      await page.getByTestId("connections-deselect").click();
      await page.getByTestId("connections-hint").click();
      await expect(page.getByTestId("connections-hint-1")).toContainText(easy.title);

      await selectSpecies(page, easy.speciesIds);
      await page.getByTestId("connections-submit").click();
      await expect(page.getByTestId("connections-banner-1")).toContainText(easy.title.toUpperCase());
      await expect(page.getByTestId("connections-grid").locator("button")).toHaveCount(6);

      await page.getByTestId("connections-shuffle").click();
      await expect(page.getByTestId("connections-grid").locator("button")).toHaveCount(6);

      await page.getByTestId("connections-grid").locator("button").first().click();
      await expect(page.getByTestId("connections-peek")).toBeVisible();
      await expect(page.getByTestId("connections-peek")).toContainText("SPECIMEN PEEK");
      await page.getByTestId("connections-inspect").click();
      await expect(page.getByTestId("connections-peek")).toBeVisible();
      await page.getByTestId("connections-peek-close").click();
      await expect(page.getByTestId("connections-peek")).toHaveCount(0);

      await assertNoHorizontalOverflow(page);
      await assertPointerAndFit(page);
    });
  }
});
