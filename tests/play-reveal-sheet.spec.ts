import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const ARTIFACT_DIR = "/opt/cursor/artifacts/biotap-after";

async function seedPlay(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    window.localStorage.setItem(
      "biotap:v1:settings",
      JSON.stringify({
        muted: true,
        tapToConfirm: false,
        holdToPlace: false,
        dragGuardMs: 500,
        pinchGuardMs: 500,
        inertiaSensitivity: 0.7,
        startOnTodaysGlobe: false,
      }),
    );
    window.localStorage.setItem("biotap.earthForces", "1");
  });
}

async function openGlobe(page: Page) {
  const dossier = page.getByTestId("mobile-species-dossier");
  if (await dossier.isVisible().catch(() => false)) {
    await page.getByTestId("place-pin-cta").click();
  }
  await page.locator('[data-testid="play-globe-frame"] canvas, [data-testid="play-globe-stage"] canvas').first().waitFor();
}

async function revealGuess(page: Page) {
  const canvas = page.locator('[data-testid="play-globe-frame"] canvas, [data-testid="play-globe-stage"] canvas').first();
  const box = await canvas.boundingBox();
  expect(box).toBeTruthy();
  await page.mouse.click(box!.x + box!.width * 0.52, box!.y + box!.height * 0.42);
  await page.getByRole("button", { name: /Next Round|See Score/i }).waitFor({ timeout: 20_000 });
}

test.describe("play reveal and field note sheet", () => {
  test.beforeAll(() => {
    fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  });

  for (const viewport of [
    { width: 360, height: 740 },
    { width: 390, height: 844 },
    { width: 402, height: 874 },
    { width: 768, height: 1024 },
    { width: 1280, height: 800 },
  ] as const) {
    test(`reveal sheet stays readable at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await seedPlay(page);
      await page.goto("/play?specimen=whale-shark");
      await openGlobe(page);
      await expect(page.getByTestId("lat-guide-label-equator")).toBeVisible({ timeout: 20_000 });
      await revealGuess(page);

      if (viewport.width < 768) {
        const sheet = page.getByTestId("field-note-sheet");
        await expect(sheet).toHaveAttribute("data-sheet-detent", "peek");
        await expect(page.getByTestId("reveal-outcome")).toBeVisible();
        const points = page.getByTestId("reveal-points");
        const pointsText = (await points.innerText()).trim();
        if (/\+0 pts/.test(pointsText)) {
          await expect(points).not.toHaveClass(/accent-emerald/);
        }
        await page.getByTestId("field-note-toggle").click();
        await expect(sheet).toHaveAttribute("data-sheet-detent", "expanded");
        const metrics = await sheet.evaluate((el) => {
          const scroll = el.querySelector("[data-testid='field-note-sheet-scroll']");
          return {
            height: Math.round(el.getBoundingClientRect().height),
            scroll: scroll ? (scroll as HTMLElement).clientHeight : 0,
            maxHeight: getComputedStyle(el).maxHeight,
          };
        });
        expect(metrics.height).toBeGreaterThanOrEqual(Math.round(viewport.height * 0.74));
        expect(metrics.scroll).toBeGreaterThan(160);
        await expect(page.getByTestId("earth-force-species-why")).toContainText(/tropical and warm temperate seas/i);
        await expect(page.getByTestId("earth-force-callout")).not.toContainText(/Kuroshio/i);
      } else {
        await expect(page.getByTestId("reveal-outcome")).toBeVisible();
        await expect(page.getByTestId("earth-force-callout")).toBeVisible();
      }

      await page.screenshot({
        path: path.join(ARTIFACT_DIR, `reveal-${viewport.width}x${viewport.height}.png`),
        animations: "disabled",
      });
    });
  }

  test("This species reframes the camera and Hide forces clears the overlay", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    await page.goto("/play?specimen=marine-iguana");
    await openGlobe(page);
    await revealGuess(page);
    await page.getByTestId("field-note-toggle").click();
    await expect(page.getByRole("button", { name: "This species" })).toBeVisible();
    await page.getByRole("button", { name: "This species" }).click();
    await expect(page.getByTestId("earth-force-callout")).toContainText(/Humboldt Cold Current/);
    await page.getByTestId("hide-forces-chip").click();
    await expect(page.getByTestId("earth-force-callout")).toHaveCount(0);
  });
});
