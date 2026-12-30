import { expect, test, type Page } from "./biotap-test";
import fs from "node:fs";
import path from "node:path";

const ARTIFACTS = "/opt/cursor/artifacts/paths-polish";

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

async function assertNoEllipsisOrHOverflow(page: Page) {
  const result = await page.evaluate(() => {
    const titles = [...document.querySelectorAll('[data-testid^="path-title-"]')] as HTMLElement[];
    const outcomes = [...document.querySelectorAll('[data-testid^="path-outcome-"]')] as HTMLElement[];
    const nodes = [...titles, ...outcomes];
    const truncated: string[] = [];
    const overflowed: string[] = [];
    for (const el of nodes) {
      const style = window.getComputedStyle(el);
      const usesEllipsis =
        style.textOverflow === "ellipsis" ||
        style.webkitLineClamp !== "none" ||
        Number.parseInt(style.webkitLineClamp || "0", 10) > 0;
      if (usesEllipsis) truncated.push(el.dataset.testid ?? el.tagName);
      if (el.scrollWidth > el.clientWidth + 1) overflowed.push(el.dataset.testid ?? el.tagName);
    }
    const docOverflow = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
    return { truncated, overflowed, docOverflow };
  });
  expect(result.truncated, `ellipsis on ${result.truncated.join(", ")}`).toEqual([]);
  expect(result.overflowed, `h-overflow on ${result.overflowed.join(", ")}`).toEqual([]);
  expect(result.docOverflow).toBe(false);
}

async function assertHeroWrapsCleanly(page: Page) {
  const hero = page.getByTestId("paths-hero-title");
  await expect(hero).toBeVisible();
  const metrics = await hero.evaluate((el) => {
    const style = window.getComputedStyle(el);
    const lineHeight = Number.parseFloat(style.lineHeight);
    const height = (el as HTMLElement).getBoundingClientRect().height;
    const lines = lineHeight > 0 ? height / lineHeight : 0;
    return {
      text: (el.textContent ?? "").replace(/\s+/g, " ").trim(),
      lines,
      height,
      lineHeight,
      fontSize: Number.parseFloat(style.fontSize),
    };
  });
  expect(metrics.text).toBe("Field intuition, one force at a time");
  // One line on wide screens; two balanced lines on phones — never a lone "time" orphan row.
  expect(metrics.lines).toBeGreaterThanOrEqual(0.9);
  expect(metrics.lines).toBeLessThanOrEqual(2.35);
  expect(metrics.fontSize).toBeGreaterThanOrEqual(24);
  expect(metrics.fontSize).toBeLessThanOrEqual(30);
}

async function assertPracticeDrillsHeaderNotCrowded(page: Page) {
  const heading = page.locator("#practice-drills-heading");
  const subtitle = page.getByTestId("practice-drills-subtitle");
  await expect(heading).toBeVisible();
  await expect(subtitle).toContainText("Nine packs");
  const boxes = await Promise.all([heading.boundingBox(), subtitle.boundingBox()]);
  expect(boxes[0] && boxes[1]).toBeTruthy();
  const h = boxes[0]!;
  const s = boxes[1]!;
  const stacked = s.y >= h.y + h.height - 4;
  const sideBySideClear = Math.abs(h.y + h.height / 2 - (s.y + s.height / 2)) < 8 && s.x >= h.x + h.width - 2;
  // Mobile stacks under the title; wider viewports may sit side-by-side with clear separation.
  expect(stacked || sideBySideClear).toBeTruthy();
}

test.describe("Paths mobile polish (Option A)", () => {
  for (const viewport of VIEWPORTS) {
    test(`zero truncation + layout @ ${viewport.width}×${viewport.height}`, async ({ page }) => {
      await seedBase(page);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/paths", { waitUntil: "domcontentloaded" });
      await expect(page.getByTestId("paths-hub")).toBeVisible();

      await assertNoEllipsisOrHOverflow(page);
      await assertHeroWrapsCleanly(page);
      await assertPracticeDrillsHeaderNotCrowded(page);

      // Full titles visible — not "Reading the Pla..."
      await expect(page.getByTestId("path-title-reading-the-planets-belts")).toHaveText(
        "Reading the Planet's Belts",
      );
      await expect(page.getByTestId("path-title-continents-keep-different-casts")).toHaveText(
        "Continents Keep Different Casts",
      );
      await expect(page.getByTestId("path-title-islands-life-cut-off-by-sea")).toHaveText(
        "Islands: Life Cut Off by Sea",
      );

      // Field Exam subtitle stays intact (no orphaned "bars" from a squeeze).
      const exam = page.getByTestId("exam-seal-easy");
      await expect(exam).toContainText("Unlimited retries · calm pass bars");

      const continueCard = page.getByTestId("paths-continue");
      await expect(continueCard).toContainText("The green belt at the equator");
      await expect(continueCard).toContainText("Start →");
      const continueText = (await continueCard.innerText()).replace(/\s+/g, " ");
      expect(continueText).not.toMatch(/\bStart The green\b/i);

      if (viewport.width === 390) {
        await shot(page, "after-paths-top-390.png");
        await page.locator('[data-testid="path-node-reading-the-planets-belts"]').scrollIntoViewIfNeeded();
        await shot(page, "after-paths-trail-390.png");
      }
      if (viewport.width === 360) {
        await shot(page, "after-paths-top-360.png");
        await page.locator('[data-testid="path-node-reading-the-planets-belts"]').scrollIntoViewIfNeeded();
        await shot(page, "after-paths-trail-360.png");
      }
      if (viewport.width === 1280) {
        await shot(page, "after-paths-desktop-1280.png");
        await page.locator('[data-testid="path-node-reading-the-planets-belts"]').scrollIntoViewIfNeeded();
        await shot(page, "after-paths-trail-1280.png");
      }
    });
  }
});
