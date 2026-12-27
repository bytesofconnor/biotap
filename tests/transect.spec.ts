import { expect, test, type Page } from "@playwright/test";

const VIEWPORTS = [
  { name: "360", width: 360, height: 740 },
  { name: "390", width: 390, height: 844 },
  { name: "1280", width: 1280, height: 800 },
] as const;

async function seedFresh(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    if (!window.sessionStorage.getItem("biotap:transect-seeded")) {
      window.localStorage.removeItem("biotap:v1:transect");
      window.localStorage.removeItem("biotap:v1:transectProgress");
      window.sessionStorage.setItem("biotap:transect-seeded", "1");
    }
  });
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  );
  expect(overflow).toBeFalsy();
}

async function assertNoClippedText(page: Page, testId: string) {
  const clipped = await page.getByTestId(testId).evaluate((el) => {
    const nodes = [el, ...el.querySelectorAll("h1, h2, p, button, a, span, label")];
    return nodes.some((node) => {
      const style = window.getComputedStyle(node);
      if (style.display === "none" || style.visibility === "hidden") return false;
      return node.scrollWidth > node.clientWidth + 1 && style.overflow !== "visible" && style.textOverflow !== "clip";
    });
  });
  expect(clipped, `${testId} has clipped text`).toBeFalsy();
}

test.describe("Vertical Transect", () => {
  for (const viewport of VIEWPORTS) {
    test(`slider, lock, reveal, pointer, and layout hold at ${viewport.name}px`, async ({ page }) => {
      await seedFresh(page);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/transect");
      await expect(page.getByTestId("transect-game")).toBeVisible();
      await expect(page.getByRole("heading", { name: "Vertical Transect" })).toBeVisible();
      await expect(page.getByTestId("transect-species-name")).toBeVisible();
      await expect(page.getByTestId("transect-clue")).toBeVisible();

      const slider = page.getByTestId("transect-slider");
      await slider.fill("3800");
      await expect(page.getByTestId("transect-readout")).toHaveText("+3,800 m · High Alpine");
      await slider.fill("-650");
      await expect(page.getByTestId("transect-readout")).toHaveText("-650 m · Deep Ocean");

      const lock = page.getByTestId("transect-lock");
      await expect(lock).toHaveCSS("cursor", "pointer");
      const lockBox = await lock.boundingBox();
      expect(lockBox, "Lock Altitude should be on screen").toBeTruthy();
      expect(lockBox!.y + lockBox!.height).toBeLessThanOrEqual(viewport.height + 1);
      await lock.click();

      await expect(page.getByTestId("transect-reveal")).toBeVisible();
      await expect(page.getByTestId("transect-true-band")).toBeVisible();
      const bandBox = await page.getByTestId("transect-true-band").boundingBox();
      expect(bandBox?.height ?? 0).toBeGreaterThanOrEqual(12);
      await expect(page.getByTestId("transect-round-score")).toContainText("/100");
      await expect(page.getByTestId("transect-why")).toBeVisible();
      const whyBox = await page.getByTestId("transect-why").boundingBox();
      expect(whyBox, "Reveal explanation should be on screen").toBeTruthy();
      expect(whyBox!.y + whyBox!.height).toBeLessThanOrEqual(viewport.height + 1);
      await expect(page.getByTestId("transect-next")).toHaveCSS("cursor", "pointer");
      const nextBox = await page.getByTestId("transect-next").boundingBox();
      expect(nextBox, "Next species should be on screen").toBeTruthy();
      expect(nextBox!.y + nextBox!.height).toBeLessThanOrEqual(viewport.height + 1);

      await assertNoHorizontalOverflow(page);
      await assertNoClippedText(page, "transect-game");

      const overflowButtons = await page.evaluate(() => {
        return [...document.querySelectorAll("button, a[href]")].flatMap((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return [];
          if (rect.right > window.innerWidth + 1 || rect.left < -1) {
            return [(el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 40)];
          }
          return [];
        });
      });
      expect(overflowButtons).toEqual([]);
    });
  }

  test("home and desktop nav expose a Transect entry", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("home-transect-card")).toBeVisible();
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Transect" }).click();
    await expect(page).toHaveURL(/\/transect/);
    await expect(page.getByTestId("transect-game")).toBeVisible();
  });

  test("daily completion persists across reload", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/transect");
    await page.evaluate(() => window.localStorage.removeItem("biotap:v1:transectProgress"));
    for (let round = 0; round < 5; round++) {
      await page.getByTestId("transect-slider").fill(String(round * 400 - 800));
      await page.getByTestId("transect-lock").click();
      await expect(page.getByTestId("transect-reveal")).toBeVisible();
      if (round < 4) await page.getByTestId("transect-next").click();
    }
    await page.getByTestId("transect-see-score").click();
    await expect(page.getByTestId("transect-summary")).toBeVisible();
    await expect(page.getByTestId("transect-share")).toHaveCSS("cursor", "pointer");
    await page.reload();
    await expect(page.getByTestId("transect-summary")).toBeVisible();
    await expect(page.getByTestId("transect-total")).toContainText("/500");
  });
});
