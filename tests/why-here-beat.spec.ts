import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const ARTIFACT_DIR = "/opt/cursor/artifacts";

async function seedPlay(page: Page) {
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
    window.localStorage.removeItem("biotap:v1:playSession");
  });
}

async function openGlobe(page: Page) {
  const canvas = page.locator('[data-testid="play-globe-frame"] canvas, [data-testid="play-globe-stage"] canvas').first();
  const cta = page.getByTestId("place-pin-cta");
  await expect
    .poll(async () => (await canvas.isVisible().catch(() => false)) || (await cta.isVisible().catch(() => false)))
    .toBe(true);
  if (await cta.isVisible().catch(() => false)) {
    await cta.click();
  }
  await canvas.waitFor({ state: "visible" });
}

async function dropPin(page: Page) {
  const canvas = page.locator('[data-testid="play-globe-frame"] canvas, [data-testid="play-globe-stage"] canvas').first();
  const box = await canvas.boundingBox();
  expect(box).toBeTruthy();
  await page.mouse.click(box!.x + box!.width * 0.52, box!.y + box!.height * 0.42);
  await expect(page.getByTestId("why-here-beat")).toBeVisible({ timeout: 20_000 });
}

async function assertBeatFits(page: Page) {
  const metrics = await page.getByTestId("why-here-beat").evaluate((el) => {
    const card = el.closest("[data-testid='why-here-card']") ?? el;
    const rect = (card as HTMLElement).getBoundingClientRect();
    const options = [...el.querySelectorAll<HTMLElement>(".why-here-option")];
    return {
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      cardRight: rect.right,
      cardLeft: rect.left,
      cardBottom: rect.bottom,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      optionHeights: options.map((option) => option.getBoundingClientRect().height),
      optionOverflow: options.some((option) => option.scrollWidth > option.clientWidth + 1),
      cursors: [...el.querySelectorAll("button")].map((button) => getComputedStyle(button).cursor),
    };
  });
  expect(metrics.overflowX).toBeFalsy();
  expect(metrics.cardLeft).toBeGreaterThanOrEqual(-1);
  expect(metrics.cardRight).toBeLessThanOrEqual(metrics.viewportWidth + 1);
  expect(metrics.cardBottom).toBeLessThanOrEqual(metrics.viewportHeight + 1);
  expect(metrics.optionHeights.every((height) => height >= 48)).toBeTruthy();
  expect(metrics.optionOverflow).toBeFalsy();
  expect(metrics.cursors.every((cursor) => cursor === "pointer")).toBeTruthy();
}

test.describe("Why Here second beat", () => {
  test.beforeAll(() => {
    fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  });

  for (const viewport of [
    { width: 360, height: 780 },
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ] as const) {
    test(`Beat 2 stays tappable and unclipped at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await seedPlay(page);
      await page.goto("/play?specimen=snow-leopard");
      await openGlobe(page);
      await dropPin(page);
      await expect(page.getByTestId("why-here-question")).toHaveText(
        /Why does the Snow Leopard (thrive here|live where it does)\?/,
      );
      await expect(page.getByTestId("why-here-pin-score")).toContainText(/Pin \d+\/100/);
      await expect(page.locator(".why-here-option")).toHaveCount(3);
      await assertBeatFits(page);
      await page.screenshot({
        path: path.join(ARTIFACT_DIR, `why-here-${viewport.width}x${viewport.height}.png`),
        animations: "disabled",
      });
    });
  }

  test("answered See pin reveal never overlaps the explanation at 390x664", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    await seedPlay(page);
    await page.goto("/play?specimen=addax");
    await openGlobe(page);
    await dropPin(page);
    await page.locator('.why-here-option[data-correct="true"]').click();
    await expect(page.getByTestId("why-here-beat")).toHaveAttribute("data-why-here-outcome", "correct");
    const insight = page.getByTestId("why-here-insight");
    const continueBtn = page.getByTestId("why-here-continue");
    await expect(insight).toBeVisible();
    await expect(continueBtn).toBeVisible();
    await expect
      .poll(async () =>
        insight.evaluate((el) => {
          const scroll = document.querySelector("[data-testid='why-here-scroll']");
          if (!scroll) return false;
          const ir = el.getBoundingClientRect();
          const sr = scroll.getBoundingClientRect();
          return ir.top >= sr.top - 0.5 && ir.bottom <= sr.bottom + 0.5;
        }),
      )
      .toBe(true);
    const metrics = await page.evaluate(() => {
      const insightEl = document.querySelector("[data-testid='why-here-insight']");
      const btn = document.querySelector("[data-testid='why-here-continue']");
      const card = document.querySelector("[data-testid='why-here-card']");
      const scroll = document.querySelector("[data-testid='why-here-scroll']");
      const footer = document.querySelector("[data-testid='why-here-footer']");
      if (!insightEl || !btn || !card || !scroll || !footer) return null;
      const ir = insightEl.getBoundingClientRect();
      const br = btn.getBoundingClientRect();
      const cr = card.getBoundingClientRect();
      const sr = scroll.getBoundingClientRect();
      const fr = footer.getBoundingClientRect();
      const overlapX = Math.min(ir.right, br.right) - Math.max(ir.left, br.left);
      const overlapY = Math.min(ir.bottom, br.bottom) - Math.max(ir.top, br.top);
      return {
        overlap: overlapX > 0.5 && overlapY > 0.5,
        insightAboveButton: ir.bottom <= br.top + 0.5,
        insightFullyReadable: ir.top >= sr.top - 0.5 && ir.bottom <= sr.bottom + 0.5,
        footerBelowScroll: fr.top >= sr.bottom - 0.5,
        btnInCard: br.top >= cr.top - 0.5 && br.bottom <= cr.bottom + 0.5,
        btnInViewport: br.bottom <= window.innerHeight + 0.5 && br.top >= -0.5,
        btnHeight: br.height,
        insightText: (insightEl.textContent || "").trim(),
      };
    });
    expect(metrics).toBeTruthy();
    expect(metrics!.overlap).toBeFalsy();
    expect(metrics!.insightAboveButton).toBeTruthy();
    expect(metrics!.insightFullyReadable).toBeTruthy();
    expect(metrics!.footerBelowScroll).toBeTruthy();
    expect(metrics!.btnInCard).toBeTruthy();
    expect(metrics!.btnInViewport).toBeTruthy();
    expect(metrics!.btnHeight).toBeGreaterThanOrEqual(44);
    expect(metrics!.insightText.length).toBeGreaterThan(12);
    await expect(continueBtn).toBeEnabled();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "why-here-answered-390x664.png"),
      animations: "disabled",
    });
    await continueBtn.click();
    await expect(page.getByRole("button", { name: /Next Round|See Score/i })).toBeVisible();
  });

  test("tapping the correct driver earns Field Instinct and continues", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    await page.goto("/play?specimen=snow-leopard");
    await openGlobe(page);
    await dropPin(page);
    await page.locator('.why-here-option[data-correct="true"]').click();
    await expect(page.getByTestId("why-here-beat")).toHaveAttribute("data-why-here-outcome", "correct");
    await expect(page.getByTestId("why-here-feedback")).toContainText("Field Instinct Earned");
    await expect(page.getByTestId("why-here-insight")).toBeVisible();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "why-here-correct-390x844.png"),
      animations: "disabled",
    });
    await page.getByTestId("why-here-continue").click();
    await expect(page.getByRole("button", { name: /Next Round|See Score/i })).toBeVisible();
  });

  test("wrong guess shows Good Guess and skip-to-reveal never blocks play", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    await page.goto("/play?specimen=snow-leopard");
    await openGlobe(page);
    await dropPin(page);
    await page.locator('.why-here-option[data-correct="false"]').first().click();
    await expect(page.getByTestId("why-here-beat")).toHaveAttribute("data-why-here-outcome", "wrong");
    await expect(page.getByTestId("why-here-feedback")).toContainText("Good Guess — See Why");
    await page.getByTestId("why-here-continue").click();
    await expect(page.getByTestId("reveal-outcome")).toBeVisible();

    await page.goto("/play?specimen=emperor-penguin");
    await openGlobe(page);
    await dropPin(page);
    await page.getByTestId("why-here-skip").click();
    await expect(page.getByTestId("why-here-beat")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Next Round|See Score/i })).toBeVisible();
  });
});
