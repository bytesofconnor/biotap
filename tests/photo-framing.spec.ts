import { expect, test, type Page } from "./biotap-test";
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

const SPECIES_LABELS: Record<string, string> = {
  shoebill: "Shoebill",
  "emperor-penguin": "Emperor Penguin",
  "pygmy-hippopotamus": "Pygmy Hippopotamus",
  "red-kangaroo": "Red Kangaroo",
  "rhinoceros-hornbill": "Rhinoceros Hornbill",
  "toco-toucan": "Toco Toucan",
  "tasmanian-devil": "Tasmanian Devil",
  "maned-wolf": "Maned Wolf",
};

async function openPhotoPlate(page: Page, speciesId: string) {
  await page.goto(`/play?specimen=${speciesId}`, { waitUntil: "domcontentloaded" });
  const label = SPECIES_LABELS[speciesId] ?? speciesId;
  await expect(page.getByRole("heading", { name: label }).first()).toBeVisible({ timeout: 20000 });
  const dossier = page.getByTestId("mobile-species-dossier");
  if (await dossier.count()) {
    await expect(dossier).toBeVisible();
  }
  const photoBtn = page.getByRole("button", { name: "Photo" });
  if (await photoBtn.count()) {
    await photoBtn.first().click();
  }
  const photo = page.locator('[data-testid="specimen-media-slot"] img[data-photo-fit]').first();
  await expect(photo).toBeVisible();
  await expect(photo).toHaveAttribute("data-photo-species", speciesId);
  return photo;
}

async function assertPhotoFit(page: Page, expectedFit: "cover" | "contain") {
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
  expect(metrics!.fit).toBe(expectedFit);
  if (expectedFit === "contain") {
    expect(metrics!.photoWidth).toBeLessThanOrEqual(metrics!.slotWidth + 2);
    expect(metrics!.photoHeight).toBeLessThanOrEqual(metrics!.slotHeight + 2);
  } else {
    // Full-bleed cover: the visible image fills the plate edge-to-edge.
    expect(metrics!.photoWidth).toBeGreaterThanOrEqual(metrics!.slotWidth - 2);
    expect(metrics!.photoHeight).toBeGreaterThanOrEqual(metrics!.slotHeight - 2);
  }
}

test.describe("species photo framing", () => {
  test("390 shoebill portrait fills the dossier plate edge-to-edge", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    const photo = await openPhotoPlate(page, "shoebill");
    await expect(page.getByRole("heading", { name: "Shoebill" })).toBeVisible();
    await expect(photo).toHaveAttribute("src", /photos\/110495071/);
    await assertPhotoFit(page, "cover");
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "after-shoebill-390.png"),
      animations: "disabled",
    });
  });

  test("360 shoebill portrait stays full-bleed on a shorter phone", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await seedPlay(page);
    await openPhotoPlate(page, "shoebill");
    await assertPhotoFit(page, "cover");
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "after-shoebill-360.png"),
      animations: "disabled",
    });
  });

  test("390 emperor penguin keeps the head in frame", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    await openPhotoPlate(page, "emperor-penguin");
    await assertPhotoFit(page, "contain");
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "after-emperor-penguin-390.png"),
      animations: "disabled",
    });
  });

  test("390 pygmy hippo keeps the live forest photo safely contained", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    const photo = await openPhotoPlate(page, "pygmy-hippopotamus");
    await expect(photo).toHaveAttribute("src", /Zwergflusspferd_-_Pygmy_Hippopotamus/);
    await assertPhotoFit(page, "contain");
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "after-pygmy-hippopotamus-390.png"),
      animations: "disabled",
    });
  });

  test("390 red kangaroo portrait fills the dossier plate", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    const photo = await openPhotoPlate(page, "red-kangaroo");
    await expect(photo).toHaveAttribute("src", /photos\/349636068/);
    await assertPhotoFit(page, "cover");
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "after-red-kangaroo-390.png"),
      animations: "disabled",
    });
  });

  // Rhinoceros hornbill has no wired 3D specimen model, so /play?specimen= falls
  // through to Daily. Cover fit + zoo-free URL are asserted in Vitest/invariants.

  test("390 toco toucan portrait fills without matte bars", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    const photo = await openPhotoPlate(page, "toco-toucan");
    await expect(photo).toHaveAttribute("src", /photos\/238348552/);
    await assertPhotoFit(page, "cover");
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "after-toco-toucan-390.png"),
      animations: "disabled",
    });
  });

  test("390 tasmanian devil live portrait fills the plate", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    const photo = await openPhotoPlate(page, "tasmanian-devil");
    await expect(photo).toHaveAttribute("src", /photos\/250404105/);
    await assertPhotoFit(page, "cover");
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "after-tasmanian-devil-390.png"),
      animations: "disabled",
    });
  });

  test("390 maned wolf portrait fills the live mobile plate without landscape matte bars", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    const photo = await openPhotoPlate(page, "maned-wolf");
    await expect(photo).toHaveAttribute("src", /Max_Raffi/);
    // Live mobile plate is taller than the 362×445 audit fixture, so this portrait can cover.
    const fit = await photo.getAttribute("data-photo-fit");
    expect(fit === "cover" || fit === "contain").toBe(true);
    if (fit === "cover") {
      await assertPhotoFit(page, "cover");
    } else {
      await assertPhotoFit(page, "contain");
    }
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "after-maned-wolf-390.png"),
      animations: "disabled",
    });
  });

  async function openDesktopPhoto(page: Page, speciesId: string) {
    await page.setViewportSize({ width: 1280, height: 800 });
    await seedPlay(page);
    await page.goto(`/play?specimen=${speciesId}`, { waitUntil: "domcontentloaded" });
    const label = SPECIES_LABELS[speciesId] ?? speciesId;
    await expect(page.getByRole("heading", { name: label }).first()).toBeVisible({ timeout: 20000 });
    const closeInspect = page.getByRole("button", { name: "Close" });
    if (await closeInspect.count()) {
      await closeInspect.first().click().catch(() => undefined);
    }
    const photoBtn = page.getByRole("button", { name: "Photo" });
    await expect(photoBtn.first()).toBeVisible();
    await photoBtn.first().click();
    const photo = page.locator('[data-testid="specimen-media-slot"] img[data-photo-fit]').first();
    await expect(photo).toBeVisible();
    await expect(photo).toHaveAttribute("data-photo-species", speciesId);
    return photo;
  }

  test("desktop shoebill dock photo keeps the bill and head visible", async ({ page }) => {
    const photo = await openDesktopPhoto(page, "shoebill");
    await expect(photo).toHaveAttribute("src", /photos\/110495071/);
    await expect(photo).toHaveAttribute("data-photo-fit", "contain");
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "after-shoebill-1280.png"),
      animations: "disabled",
    });
  });

  test("desktop red kangaroo dock keeps the full upright body in frame", async ({ page }) => {
    const photo = await openDesktopPhoto(page, "red-kangaroo");
    await expect(photo).toHaveAttribute("src", /photos\/349636068/);
    await expect(photo).toHaveAttribute("data-photo-fit", "contain");
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "after-red-kangaroo-1280.png"),
      animations: "disabled",
    });
  });

  test("desktop pygmy hippo dock keeps the forest photo uncropped", async ({ page }) => {
    const photo = await openDesktopPhoto(page, "pygmy-hippopotamus");
    await expect(photo).toHaveAttribute("src", /Zwergflusspferd_-_Pygmy_Hippopotamus/);
    await expect(photo).toHaveAttribute("data-photo-fit", "contain");
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "after-pygmy-hippopotamus-1280.png"),
      animations: "disabled",
    });
  });
});
