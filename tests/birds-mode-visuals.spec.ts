import { expect, test, type Page } from "./biotap-test";
import fs from "node:fs";
import path from "node:path";

const ARTIFACT_DIR = "/opt/cursor/artifacts";

async function seedPlay(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:e2e:specimens3d", "1");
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
        specimens3d: true,
      }),
    );
  });
}

async function saveShot(page: Page, name: string) {
  if (process.env.CI) return;
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(ARTIFACT_DIR, `${name}.png`), fullPage: false });
}

async function assertNoOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(overflow).toBeFalsy();
}

async function waitForToucanModel(page: Page) {
  await expect(page.getByTestId("specimen-3d-canvas")).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId("specimen-3d-host")).toHaveAttribute("data-specimen-live", "true", {
    timeout: 20000,
  });
  await expect(page.getByText("Drag to rotate 360°")).toBeVisible({ timeout: 20000 });
}

async function assertTapTargets(page: Page) {
  const buttons = page.locator("button:visible");
  const count = await buttons.count();
  for (let i = 0; i < count; i++) {
    const button = buttons.nth(i);
    const box = await button.boundingBox();
    if (!box) continue;
    const label = ((await button.getAttribute("aria-label")) || (await button.innerText()) || "").trim();
    if (label === "3D" || label === "Plate" || label === "Photo" || label === "Play Call" || label.startsWith("Place Pin")) {
      expect(box.height, `${label} tap target`).toBeGreaterThanOrEqual(44);
    }
  }
}

test.describe("Birds Mode visuals", () => {
  test("390px /birds shows toucan 3D, Play Call, and no photo hint", async ({ page }) => {
    await seedPlay(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/birds?date=2026-12-24");
    await expect(page.getByRole("heading", { name: "Keel-billed Toucan" })).toBeVisible();
    await expect(page.getByText("Listen, then place the singer")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Photo Hint/ })).toHaveCount(0);
    await expect(page.getByTestId("play-call-button")).toBeVisible();
    await expect(page.getByTestId("birds-listen-player")).toBeVisible();
    await expect(page.getByTestId("specimen-view-toggle")).toBeVisible();
    await waitForToucanModel(page);
    await expect(page.getByTestId("specimen-view-toggle").getByRole("button", { name: "3D" })).toHaveAttribute("aria-pressed", "true");
    await assertNoOverflow(page);
    await assertTapTargets(page);
    await saveShot(page, "birds-toucan-390-preguess");

    await page.getByTestId("specimen-view-toggle").getByRole("button", { name: "Photo" }).click();
    await expect(page.getByTestId("specimen-view-toggle").getByRole("button", { name: "Photo" })).toHaveAttribute("aria-pressed", "true");
    await saveShot(page, "birds-toucan-390-photo");

    await page.getByTestId("place-pin-cta").click();
    const canvas = page.locator('[data-testid="play-globe-frame"] canvas').first();
    await canvas.waitFor();
    const box = await canvas.boundingBox();
    await page.mouse.click(box!.x + box!.width * 0.52, box!.y + box!.height * 0.42);
    await expect(page.getByRole("button", { name: "Earth forces overlay" })).toBeVisible();
    await saveShot(page, "birds-toucan-390-reveal");
  });

  test("360px /birds stays proportional and can open a cutout-plate bird", async ({ page }) => {
    await seedPlay(page);
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/birds?date=2026-12-24");
    await expect(page.getByRole("heading", { name: "Keel-billed Toucan" })).toBeVisible();
    await expect(page.getByTestId("specimen-view-toggle")).toBeVisible();
    await waitForToucanModel(page);
    await assertNoOverflow(page);
    await saveShot(page, "birds-toucan-360-preguess");

    async function guessAndAdvance() {
      await page.getByTestId("place-pin-cta").click();
      const canvas = page.locator('[data-testid="play-globe-frame"] canvas').first();
      await canvas.waitFor();
      const box = await canvas.boundingBox();
      await page.mouse.click(box!.x + box!.width * 0.52, box!.y + box!.height * 0.42);
      await page.getByTestId("why-here-skip").click();
      await page.getByRole("button", { name: "Next Round →" }).click();
    }

    await guessAndAdvance();
    await guessAndAdvance();
    await expect(page.getByRole("heading", { name: "Himalayan Monal" })).toBeVisible();
    await expect(page.getByTestId("specimen-view-toggle")).toBeVisible();
    await expect(page.getByTestId("specimen-view-toggle").getByRole("button", { name: "Plate" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByTestId("specimen-cutout-plate")).toBeVisible();
    await expect(page.getByRole("button", { name: /inspect.*Himalayan Monal field plate/i })).toBeVisible();
    await page.getByTestId("specimen-view-toggle").getByRole("button", { name: "Photo" }).click();
    await expect(page.getByRole("button", { name: /inspect.*Himalayan Monal photo/i })).toBeVisible();
    await expect(page.getByTestId("play-call-button")).toBeVisible();
    await expect(page.getByText("Listen, then place the singer")).toHaveCount(0);
    await assertNoOverflow(page);
    await saveShot(page, "birds-monal-360-cutout-plate");
  });

  test("desktop /birds shows the specimen panel beside the globe", async ({ page }) => {
    await seedPlay(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/birds?date=2026-12-24");
    await expect(page.getByTestId("field-specimen-card")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Keel-billed Toucan" })).toBeVisible();
    await expect(page.getByTestId("specimen-view-toggle")).toBeVisible();
    await waitForToucanModel(page);
    await expect(page.getByTestId("play-call-button")).toBeVisible();
    await expect(page.getByRole("button", { name: /Photo Hint/ })).toHaveCount(0);
    await assertNoOverflow(page);
    await saveShot(page, "birds-toucan-desktop-preguess");

    const canvas = page.locator('[data-testid="play-globe-stage"] canvas').first();
    await canvas.waitFor();
    const box = await canvas.boundingBox();
    await page.mouse.click(box!.x + box!.width * 0.52, box!.y + box!.height * 0.42);
    await expect(page.getByRole("button", { name: "Earth forces overlay" })).toBeVisible();
    await saveShot(page, "birds-toucan-desktop-reveal");
  });
});
