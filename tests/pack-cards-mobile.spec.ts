import { expect, test, type Page } from "./biotap-test";
import fs from "node:fs";
import path from "node:path";

const ARTIFACTS = "/opt/cursor/artifacts/pack-cards-fix";

const VIEWPORTS = [
  { width: 360, height: 780, label: "360" },
  { width: 390, height: 844, label: "390" },
  { width: 402, height: 874, label: "402" },
  { width: 768, height: 1024, label: "768" },
  { width: 1280, height: 800, label: "1280" },
] as const;

async function seedBase(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    window.localStorage.setItem(
      "biotap:v1:settings",
      JSON.stringify({
        muted: true,
        tapToConfirm: true,
        holdToPlace: false,
        dragGuardMs: 0,
        pinchGuardMs: 0,
        inertiaSensitivity: 0.7,
        startOnTodaysGlobe: false,
        specimens3d: true,
      }),
    );
  });
}

async function shot(page: Page, name: string) {
  fs.mkdirSync(ARTIFACTS, { recursive: true });
  const target = path.join(ARTIFACTS, name);
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const buffer = await page.screenshot({ type: "png", animations: "disabled" });
      fs.writeFileSync(target, buffer);
      return;
    } catch (error) {
      lastError = error;
      await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
    }
  }
  throw lastError;
}

async function assertTextFits(page: Page, testIds: string[]) {
  const result = await page.evaluate((ids) => {
    const overflowed: string[] = [];
    const ellipsis: string[] = [];
    for (const id of ids) {
      const el = document.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
      if (!el) {
        overflowed.push(`${id}:missing`);
        continue;
      }
      const style = window.getComputedStyle(el);
      const usesClamp =
        style.webkitLineClamp !== "none" && Number.parseInt(style.webkitLineClamp || "0", 10) > 0;
      if (usesClamp || style.textOverflow === "ellipsis") ellipsis.push(id);
      if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) {
        overflowed.push(id);
      }
    }
    return { overflowed, ellipsis };
  }, testIds);
  expect(result.ellipsis, `ellipsis/clamp on ${result.ellipsis.join(", ")}`).toEqual([]);
  expect(result.overflowed, `clip on ${result.overflowed.join(", ")}`).toEqual([]);
}

async function assertEqualHeights(page: Page, selector: string) {
  const heights = await page.evaluate((sel) => {
    return [...document.querySelectorAll(sel)].map((el) => Math.round(el.getBoundingClientRect().height));
  }, selector);
  expect(heights.length).toBeGreaterThan(0);
  const min = Math.min(...heights);
  const max = Math.max(...heights);
  expect(max - min, `heights ${heights.join(",")}`).toBeLessThanOrEqual(1);
}

async function assertCardFitsViewport(page: Page, cardSelector: string, viewportWidth: number) {
  const widths = await page.evaluate((sel) => {
    return [...document.querySelectorAll(sel)].map((el) => el.getBoundingClientRect().width);
  }, cardSelector);
  for (const width of widths) {
    expect(width).toBeLessThanOrEqual(viewportWidth - 24);
  }
}

async function assertScrollerDoesNotClipTopBorder(page: Page, scrollerTestId: string, cardSelector: string) {
  const metrics = await page.evaluate(
    ({ scrollerId, cardSel }) => {
      const scroller = document.querySelector(`[data-testid="${scrollerId}"]`) as HTMLElement | null;
      const card = document.querySelector(cardSel) as HTMLElement | null;
      if (!scroller || !card) return null;
      const scrollerRect = scroller.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      return {
        cardTop: cardRect.top,
        scrollerTop: scrollerRect.top,
        delta: cardRect.top - scrollerRect.top,
      };
    },
    { scrollerId: scrollerTestId, cardSel: cardSelector },
  );
  expect(metrics).toBeTruthy();
  expect(metrics!.delta).toBeGreaterThanOrEqual(4);
}

async function assertScrollerAllowsHoverLift(page: Page, scrollerTestId: string, cardSelector: string) {
  const card = page.locator(cardSelector).first();
  await card.hover({ force: true }).catch(() => undefined);
  const metrics = await page.evaluate(
    ({ scrollerId, cardSel }) => {
      const scroller = document.querySelector(`[data-testid="${scrollerId}"]`) as HTMLElement | null;
      const cardEl = document.querySelector(cardSel) as HTMLElement | null;
      if (!scroller || !cardEl) return null;
      return {
        delta: cardEl.getBoundingClientRect().top - scroller.getBoundingClientRect().top,
      };
    },
    { scrollerId: scrollerTestId, cardSel: cardSelector },
  );
  expect(metrics).toBeTruthy();
  expect(metrics!.delta).toBeGreaterThanOrEqual(0);
}

async function assertHomePathsHeadingSingleLine(page: Page) {
  const heading = page.getByTestId("home-paths-heading");
  await expect(heading).toHaveText("Easy · Medium · Hard");
  const metrics = await heading.evaluate((el) => {
    const style = window.getComputedStyle(el);
    const lineHeight = Number.parseFloat(style.lineHeight);
    const height = (el as HTMLElement).getBoundingClientRect().height;
    return {
      lines: lineHeight > 0 ? height / lineHeight : 0,
      scrollWidth: (el as HTMLElement).scrollWidth,
      clientWidth: (el as HTMLElement).clientWidth,
      whiteSpace: style.whiteSpace,
    };
  });
  expect(metrics.lines).toBeLessThanOrEqual(1.15);
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
}

test.describe("Pack cards mobile overflow / truncation / border clip", () => {
  for (const viewport of VIEWPORTS) {
    test(`home packs + paths heading @ ${viewport.width}×${viewport.height}`, async ({ page }) => {
      await seedBase(page);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.getByTestId("home-paths-card")).toBeVisible();
      await expect(page.getByTestId("practice-packs-scroller")).toBeVisible();

      await assertHomePathsHeadingSingleLine(page);

      const packTitleIds = [
        "practice-pack-title-island-endemics",
        "practice-pack-title-wallacea-australasia",
        "practice-pack-title-earth-forces",
        "practice-pack-title-gondwana-relics",
      ];
      const packTaglineIds = [
        "practice-pack-tagline-island-endemics",
        "practice-pack-tagline-wallacea-australasia",
        "practice-pack-tagline-earth-forces",
        "practice-pack-tagline-gondwana-relics",
        "practice-pack-tagline-migration-flyways",
      ];
      await assertTextFits(page, [...packTitleIds, ...packTaglineIds]);

      if (viewport.width < 768) {
        await assertCardFitsViewport(page, "[data-testid^='practice-pack-card-']", viewport.width);
        await assertEqualHeights(page, "[data-testid^='practice-pack-card-']");
        await assertScrollerDoesNotClipTopBorder(
          page,
          "practice-packs-scroller",
          "[data-testid='practice-pack-card-island-endemics']",
        );
        await assertScrollerAllowsHoverLift(
          page,
          "practice-packs-scroller",
          "[data-testid='practice-pack-card-island-endemics']",
        );
      } else {
        // Desktop: equal heights within each grid row (first 3 / next 3 / last 3 for lg:3 cols,
        // or first 2 / next 2 at md).
        const heights = await page.evaluate(() =>
          [...document.querySelectorAll("[data-testid^='practice-pack-card-']")].map((el) =>
            Math.round(el.getBoundingClientRect().height),
          ),
        );
        const cols = viewport.width >= 1280 ? 3 : 2;
        for (let i = 0; i < heights.length; i += cols) {
          const row = heights.slice(i, i + cols);
          expect(Math.max(...row) - Math.min(...row)).toBeLessThanOrEqual(1);
        }
      }

      const docOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      );
      expect(docOverflow).toBe(false);

      if (viewport.width === 390) {
        await page.getByTestId("home-paths-card").scrollIntoViewIfNeeded();
        await shot(page, "after-home-paths-390.png");
        await page.getByTestId("practice-pack-card-gondwana-relics").scrollIntoViewIfNeeded();
        await shot(page, "after-home-packs-gondwana-390.png");
      }
      if (viewport.width === 360) {
        await page.getByTestId("home-paths-card").scrollIntoViewIfNeeded();
        await shot(page, "after-home-paths-360.png");
      }
      if (viewport.width === 1280) {
        await page.getByTestId("practice-packs-scroller").scrollIntoViewIfNeeded();
        await shot(page, "after-home-packs-desktop-1280.png");
      }
    });

    test(`paths practice drills @ ${viewport.width}×${viewport.height}`, async ({ page }) => {
      await seedBase(page);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/paths", { waitUntil: "domcontentloaded" });
      await expect(page.getByTestId("practice-drills-scroller")).toBeVisible();

      const titleIds = [
        "practice-drill-title-island-endemics",
        "practice-drill-title-wallacea-australasia",
        "practice-drill-title-earth-forces",
        "practice-drill-title-gondwana-relics",
      ];
      const taglineIds = [
        "practice-drill-tagline-island-endemics",
        "practice-drill-tagline-earth-forces",
        "practice-drill-tagline-gondwana-relics",
        "practice-drill-tagline-migration-flyways",
      ];
      await assertTextFits(page, [...titleIds, ...taglineIds]);

      if (viewport.width < 768) {
        await assertCardFitsViewport(page, "[data-testid^='practice-drill-card-']", viewport.width);
        await assertEqualHeights(page, "[data-testid^='practice-drill-card-']");
        await assertScrollerDoesNotClipTopBorder(
          page,
          "practice-drills-scroller",
          "[data-testid='practice-drill-card-island-endemics'] a",
        );
        await assertScrollerAllowsHoverLift(
          page,
          "practice-drills-scroller",
          "[data-testid='practice-drill-card-island-endemics'] a",
        );
      } else {
        const heights = await page.evaluate(() =>
          [...document.querySelectorAll("[data-testid^='practice-drill-card-']")].map((el) =>
            Math.round(el.getBoundingClientRect().height),
          ),
        );
        for (let i = 0; i < heights.length; i += 3) {
          const row = heights.slice(i, i + 3);
          expect(Math.max(...row) - Math.min(...row)).toBeLessThanOrEqual(1);
        }
      }

      if (viewport.width === 390) {
        await page.getByTestId("practice-drill-card-island-endemics").scrollIntoViewIfNeeded();
        await shot(page, "after-paths-drills-island-390.png");
        await page.getByTestId("practice-drill-card-earth-forces").scrollIntoViewIfNeeded();
        await shot(page, "after-paths-drills-earth-forces-390.png");
      }
      if (viewport.width === 1280) {
        await page.getByTestId("practice-drills-scroller").scrollIntoViewIfNeeded();
        await shot(page, "after-paths-drills-desktop-1280.png");
      }
    });
  }
});
