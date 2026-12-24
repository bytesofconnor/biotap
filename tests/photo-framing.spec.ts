import { expect, test, type Page } from "@playwright/test";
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
        specimens3d: true,
      }),
    );
  });
}

async function openPhotoPlate(page: Page, speciesId: string) {
  await page.goto(`/play?specimen=${speciesId}`, { waitUntil: "networkidle" });
  await expect(page.getByTestId("mobile-species-dossier").or(page.getByTestId("field-specimen-card"))).toBeVisible();
  const photoBtn = page.getByRole("button", { name: "Photo" });
  if (await photoBtn.count()) {
    await photoBtn.first().click();
  }
  const photo = page.locator('[data-testid="specimen-media-slot"] img[data-photo-fit]').first();
  await expect(photo).toBeVisible();
  await expect(photo).toHaveAttribute("data-photo-species", speciesId);
  return photo;
}

async function assertPhotoUncropped(page: Page) {
  const metrics = await page.evaluate(() => {
    const slot = document.querySelector('[data-testid="specimen-media-slot"]');
    const photo = slot?.querySelector("img[data-photo-fit]");
    if (!(slot instanceof HTMLElement) || !(photo instanceof HTMLImageElement)) return null;
    const slotBox = slot.getBoundingClientRect();
    const photoBox = photo.getBoundingClientRect();
    return {
      fit: photo.getAttribute("data-photo-fit"),
      naturalWidth: photo.naturalWidth,
      naturalHeight: photo.naturalHeight,
      slotWidth: slotBox.width,
      slotHeight: slotBox.height,
      photoWidth: photoBox.width,
      photoHeight: photoBox.height,
      complete: photo.complete && photo.naturalWidth > 0,
    };
  });
  expect(metrics).toBeTruthy();
  expect(metrics!.complete).toBe(true);
  expect(metrics!.fit).toBe("contain");
  expect(metrics!.photoWidth).toBeLessThanOrEqual(metrics!.slotWidth + 1);
  expect(metrics!.photoHeight).toBeLessThanOrEqual(metrics!.slotHeight + 1);
}

test.describe("species photo framing", () => {
  test("390 shoebill photo keeps the full wild bird in the dossier plate", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    const photo = await openPhotoPlate(page, "shoebill");
    await expect(page.getByRole("heading", { name: "Shoebill" })).toBeVisible();
    await expect(photo).toHaveAttribute("src", /Shoebill_%28Balaeniceps_rex%29%2C_Uganda/);
    await assertPhotoUncropped(page);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "after-shoebill-390.png"),
      animations: "disabled",
    });
  });

  test("360 shoebill photo stays fully framed on a shorter phone", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await seedPlay(page);
    await openPhotoPlate(page, "shoebill");
    await assertPhotoUncropped(page);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "after-shoebill-360.png"),
      animations: "disabled",
    });
  });

  test("390 emperor penguin keeps the head in frame", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    await openPhotoPlate(page, "emperor-penguin");
    await assertPhotoUncropped(page);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "after-emperor-penguin-390.png"),
      animations: "disabled",
    });
  });

  test("390 pygmy hippo uses the live forest photo without cropping the head", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    const photo = await openPhotoPlate(page, "pygmy-hippopotamus");
    await expect(photo).toHaveAttribute("src", /Zwergflusspferd_-_Pygmy_Hippopotamus/);
    await assertPhotoUncropped(page);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "after-pygmy-hippopotamus-390.png"),
      animations: "disabled",
    });
  });

  test("390 red kangaroo uses the wild public-domain photo", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    const photo = await openPhotoPlate(page, "red-kangaroo");
    await expect(photo).toHaveAttribute("src", /Gfp-red-kangaroo-side/);
    await assertPhotoUncropped(page);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "after-red-kangaroo-390.png"),
      animations: "disabled",
    });
  });

  test("desktop shoebill dock photo keeps the bill and head visible", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await seedPlay(page);
    await page.goto("/play?specimen=shoebill", { waitUntil: "networkidle" });
    const photoBtn = page.getByRole("button", { name: "Photo" });
    if (await photoBtn.count()) await photoBtn.first().click();
    const photo = page.locator('[data-testid="specimen-media-slot"] img[data-photo-fit]').first();
    await expect(photo).toBeVisible();
    await expect(photo).toHaveAttribute("data-photo-fit", "contain");
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "after-shoebill-1280.png"),
      animations: "disabled",
    });
  });
});
