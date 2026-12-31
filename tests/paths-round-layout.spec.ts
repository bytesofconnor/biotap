import { expect, test, type Page } from "./biotap-test";
import fs from "node:fs";
import path from "node:path";

const ARTIFACTS = "/opt/cursor/artifacts/paths-round";

const VIEWPORTS = [
  { width: 360, height: 780, label: "360" },
  { width: 390, height: 844, label: "390" },
  { width: 402, height: 874, label: "402" },
  { width: 768, height: 1024, label: "768" },
  { width: 1280, height: 800, label: "1280" },
] as const;

async function seedBase(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:e2e:specimens3d", "1");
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
  if (process.env.CI) return;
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

async function openUnit(page: Page) {
  await page.goto("/paths/reading-the-planets-belts/unit-1", { waitUntil: "domcontentloaded" });
  const skip = page.getByRole("button", { name: /Skip lesson card/i });
  const exit = page.getByTestId("path-exit-button");
  await expect(async () => {
    if (await skip.isVisible()) await skip.click();
    await expect(exit).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
  await expect(page.getByTestId("path-session")).toBeVisible();
}

async function assertPathsPill(page: Page) {
  const exit = page.getByTestId("path-exit-button");
  await expect(exit).toBeVisible();
  await expect(exit).toHaveText("‹ Paths");
  const metrics = await exit.evaluate((el) => {
    const node = el as HTMLElement;
    const style = window.getComputedStyle(node);
    const rect = node.getBoundingClientRect();
    const lineHeight = Number.parseFloat(style.lineHeight) || Number.parseFloat(style.fontSize);
    return {
      width: rect.width,
      height: rect.height,
      whiteSpace: style.whiteSpace,
      lines: lineHeight > 0 ? rect.height / lineHeight : 1,
      overflow: node.scrollWidth > node.clientWidth + 1,
    };
  });
  expect(metrics.whiteSpace === "nowrap" || metrics.lines <= 1.35).toBeTruthy();
  expect(metrics.overflow).toBeFalsy();
  expect(metrics.height).toBeLessThanOrEqual(52);
  expect(metrics.width).toBeGreaterThan(metrics.height);
  expect(metrics.width).toBeGreaterThanOrEqual(60);

  const overlap = await page.evaluate(() => {
    const exitEl = document.querySelector('[data-testid="path-exit-button"]') as HTMLElement | null;
    const header = exitEl?.parentElement;
    if (!exitEl || !header) return true;
    const a = exitEl.getBoundingClientRect();
    const siblings = [...header.children].filter((child) => child !== exitEl) as HTMLElement[];
    return siblings.some((sib) => {
      const b = sib.getBoundingClientRect();
      const separated =
        a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1;
      return !separated;
    });
  });
  expect(overlap).toBeFalsy();
}

async function assertInside(outer: { x: number; y: number; width: number; height: number }, inner: { x: number; y: number; width: number; height: number }) {
  expect(inner.x).toBeGreaterThanOrEqual(outer.x - 1);
  expect(inner.y).toBeGreaterThanOrEqual(outer.y - 1);
  expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width + 1);
  expect(inner.y + inner.height).toBeLessThanOrEqual(outer.y + outer.height + 1);
}

test.describe("Paths round layout (BIO-66)", () => {
  for (const viewport of VIEWPORTS) {
    test(`header, dossier/globe, and Field cues @ ${viewport.width}×${viewport.height}`, async ({ page }) => {
      const consoleErrors: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });
      page.on("pageerror", (error) => consoleErrors.push(error.message));

      await seedBase(page);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await openUnit(page);
      await assertPathsPill(page);

      const mobile = viewport.width < 768;
      if (mobile) {
        await expect(page.getByTestId("path-mobile-dossier")).toBeVisible();
        await expect(page.getByTestId("path-place-pin-cta")).toBeVisible();
        await expect(page.getByTestId("path-globe-frame")).toBeHidden();

        const media = page.getByTestId("specimen-media-slot");
        await expect(media).toBeVisible();
        const mediaBox = await media.boundingBox();
        expect(mediaBox).toBeTruthy();
        if (viewport.width === 390) {
          expect(mediaBox!.height).toBeGreaterThanOrEqual(200);
        } else {
          expect(mediaBox!.height).toBeGreaterThanOrEqual(180);
        }

        const toggle = page.getByTestId("specimen-view-toggle");
        await expect(toggle).toBeVisible();
        const toggleBox = await toggle.boundingBox();
        expect(toggleBox).toBeTruthy();
        await assertInside(mediaBox!, toggleBox!);

        await expect(page.locator('[data-testid="specimen-media-slot"] canvas')).toBeVisible({ timeout: 20_000 });
        const rotateHint = page.getByText("Drag to rotate 360°");
        await expect(rotateHint).toBeVisible({ timeout: 20_000 });
        const hintBox = await rotateHint.boundingBox();
        expect(hintBox).toBeTruthy();
        await assertInside(mediaBox!, hintBox!);

        if (viewport.width === 360 || viewport.width === 390) {
          await shot(page, `after-dossier-${viewport.label}.png`);
        }

        await page.getByTestId("path-place-pin-cta").click();
        await expect(page.getByTestId("path-species-pill")).toBeVisible();
      } else {
        await expect(page.getByTestId("path-place-pin-cta")).toHaveCount(0);
        await expect(page.getByText("FIELD SPECIMEN")).toBeVisible();
        await expect(page.locator("aside")).toBeVisible();
      }

      const canvas = page.locator('[data-testid="path-globe-frame"] canvas').first();
      await expect(canvas).toBeVisible({ timeout: 30_000 });
      await expect
        .poll(async () => {
          const box = await canvas.boundingBox();
          return Boolean(box && box.width > 8 && box.height > 8);
        })
        .toBe(true);

      const globe = page.getByTestId("path-globe-frame");
      const hintBar = page.getByTestId("path-hint-bar");
      await expect(globe).toBeVisible();
      await expect(hintBar).toBeVisible();
      const globeBox = await globe.boundingBox();
      const hintBox = await hintBar.boundingBox();
      const canvasBox = await canvas.boundingBox();
      expect(globeBox && hintBox && canvasBox).toBeTruthy();
      expect(globeBox!.y + globeBox!.height).toBeLessThanOrEqual(hintBox!.y + 1);

      const globeCenterY = globeBox!.y + globeBox!.height / 2;
      const canvasCenterY = canvasBox!.y + canvasBox!.height / 2;
      expect(Math.abs(canvasCenterY - globeCenterY)).toBeLessThanOrEqual(8);

      if (mobile && (viewport.width === 360 || viewport.width === 390)) {
        await shot(page, `after-globe-${viewport.label}.png`);
      }
      if (viewport.width === 1280) {
        await shot(page, "after-desktop-1280.png");
        const aside = await page.locator("aside").boundingBox();
        expect(aside).toBeTruthy();
        expect(aside!.width).toBeGreaterThanOrEqual(300);
        expect(globeBox!.x).toBeGreaterThanOrEqual(aside!.x + aside!.width - 2);
      }

      await page.getByTestId("path-hint-button").click();
      const sheet = page.getByTestId("path-hint-sheet");
      await expect(sheet).toBeVisible();
      const footer = sheet.getByText(/Lesson hints are free on this trail|Hints cost points on this check/);
      await expect(footer).toBeVisible();
      const reveal = page.getByTestId("path-reveal-hint");
      await expect(reveal).toBeVisible();
      const close = page.getByRole("button", { name: "Close" });
      await expect(close).toBeVisible();

      const stacking = await page.evaluate(() => {
        const footerEl = [...document.querySelectorAll("#path-hint-sheet p")].at(-1) as HTMLElement | undefined;
        const revealEl = document.querySelector('[data-testid="path-reveal-hint"]') as HTMLElement | null;
        const closeEl = document.querySelector('[aria-label="Close"]') as HTMLElement | null;
        const hintBarEl = document.querySelector('[data-testid="path-hint-bar"]') as HTMLElement | null;
        const dialog = document.querySelector('[role="dialog"]') as HTMLElement | null;
        const dialogZ = dialog ? Number.parseInt(window.getComputedStyle(dialog.parentElement ?? dialog).zIndex || "0", 10) : 0;
        const hintZ = hintBarEl ? Number.parseInt(window.getComputedStyle(hintBarEl).zIndex || "0", 10) : 0;
        const check = (el: HTMLElement | null) => {
          if (!el) return { ok: false, reason: "missing" };
          const rect = el.getBoundingClientRect();
          const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
          const inView = rect.top >= 0 && rect.bottom <= window.innerHeight + 1 && rect.height > 0;
          return {
            ok: Boolean(hit && (el === hit || el.contains(hit))) && inView && dialogZ > hintZ,
            bottom: rect.bottom,
            dialogZ,
            hintZ,
            hit: hit?.tagName ?? null,
          };
        };
        return { footer: check(footerEl ?? null), reveal: check(revealEl), close: check(closeEl) };
      });
      expect(stacking.footer.ok, JSON.stringify(stacking.footer)).toBeTruthy();
      expect(stacking.reveal.ok, JSON.stringify(stacking.reveal)).toBeTruthy();
      expect(stacking.close.ok, JSON.stringify(stacking.close)).toBeTruthy();

      await reveal.click();
      await expect(sheet).toContainText(/habitat|elevation|forest|rain/i);

      if (mobile && (viewport.width === 360 || viewport.width === 390)) {
        await shot(page, `after-field-cues-${viewport.label}.png`);
      }

      await close.click();
      await expect(sheet).toHaveCount(0);

      const noisy = consoleErrors.filter(
        (text) =>
          !/Download the React DevTools/i.test(text) &&
          !/Failed to load resource/i.test(text) &&
          !/net::ERR_/i.test(text),
      );
      expect(noisy, noisy.join("\n")).toEqual([]);
    });
  }
});
