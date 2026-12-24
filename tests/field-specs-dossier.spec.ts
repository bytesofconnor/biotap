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

async function assertDossierFits(page: Page) {
  const dossier = page.getByTestId("mobile-species-dossier");
  await expect(dossier).toBeVisible();
  await expect(page.getByTestId("specimen-field-specs")).toBeVisible();
  await expect(page.getByTestId("place-pin-cta")).toBeVisible();

  const metrics = await page.evaluate(() => {
    const scroll = document.querySelector('[data-testid="mobile-species-dossier"] > div');
    const cta = document.querySelector('[data-testid="place-pin-cta"]');
    const specs = document.querySelector('[data-testid="specimen-field-specs"]');
    if (!(scroll instanceof HTMLElement) || !(cta instanceof HTMLElement) || !(specs instanceof HTMLElement)) {
      return null;
    }
    const ctaBox = cta.getBoundingClientRect();
    const specsBox = specs.getBoundingClientRect();
    return {
      scrollOverflow: scroll.scrollHeight > scroll.clientHeight + 2,
      ctaBottom: ctaBox.bottom,
      viewportHeight: window.innerHeight,
      specsWidth: specsBox.width,
      specsScrollWidth: specs.scrollWidth,
      cellOverflow: [...specs.querySelectorAll("div")].some((cell) => cell.scrollWidth > cell.clientWidth + 1),
    };
  });
  expect(metrics).toBeTruthy();
  expect(metrics!.scrollOverflow).toBeFalsy();
  expect(metrics!.ctaBottom).toBeLessThanOrEqual(metrics!.viewportHeight + 1);
  expect(metrics!.specsScrollWidth).toBeLessThanOrEqual(metrics!.specsWidth + 1);
  expect(metrics!.cellOverflow).toBeFalsy();
}

test.describe("Field Specs dossier polish", () => {
  test("390 whale shark: strip, clean binomial, CTA above the fold", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    await page.goto("/play?specimen=whale-shark");
    await assertDossierFits(page);
    await expect(page.getByTestId("specimen-binomial")).toHaveText(/Rhincodon typus/i);
    await expect(page.getByTestId("specimen-field-specs")).toContainText(/Range/i);
    await expect(page.getByTestId("specimen-field-specs")).toContainText(/Earth Force/i);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "field-specs-whale-shark-390.png"),
      animations: "disabled",
    });
  });

  test("390 komodo: geographic binomial omitted pre-guess", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    await page.goto("/play?specimen=komodo-dragon");
    await assertDossierFits(page);
    await expect(page.getByTestId("specimen-binomial")).toHaveCount(0);
    await expect(page.getByText(/komodoensis/i)).toHaveCount(0);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "field-specs-komodo-dragon-390.png"),
      animations: "disabled",
    });
  });

  test("390 long-value strip + 360/430 narrow fit", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    await page.goto("/play?specimen=socotra-dragon-blood-tree");
    await assertDossierFits(page);
    await expect(page.getByTestId("specimen-field-specs")).toContainText(/Pocket endemic/i);
    await expect(page.getByTestId("specimen-field-specs")).toContainText(/Gondwana Relic/i);
    await expect(page.getByTestId("specimen-field-specs")).toContainText(/300/i);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "field-specs-socotra-390.png"),
      animations: "disabled",
    });

    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/play?specimen=socotra-dragon-blood-tree");
    await assertDossierFits(page);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "field-specs-socotra-360.png"),
      animations: "disabled",
    });

    await page.setViewportSize({ width: 430, height: 932 });
    await page.goto("/play?specimen=whale-shark");
    await assertDossierFits(page);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "field-specs-whale-shark-430.png"),
      animations: "disabled",
    });
  });

  test("desktop dock shows Field Specs strip", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await seedPlay(page);
    await page.goto("/play?specimen=whale-shark");
    await expect(page.getByTestId("field-specimen-dock")).toBeVisible();
    await expect(page.getByTestId("specimen-field-specs")).toBeVisible();
    await expect(page.getByTestId("specimen-binomial")).toHaveText(/Rhincodon typus/i);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "field-specs-whale-shark-desktop.png"),
      animations: "disabled",
    });
  });

  test("post-reveal dossier restores geographic binomial", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    await page.goto("/play?specimen=komodo-dragon");
    await expect(page.getByTestId("specimen-binomial")).toHaveCount(0);
    await page.getByTestId("place-pin-cta").click();
    const canvas = page.locator('[data-testid="play-globe-frame"] canvas').first();
    await canvas.waitFor();
    const box = await canvas.boundingBox();
    expect(box).toBeTruthy();
    await page.mouse.click(box!.x + box!.width * 0.52, box!.y + box!.height * 0.42);
    await page.getByRole("button", { name: /Next Round|See Score/i }).waitFor({ timeout: 15_000 });
    const expand = page.getByRole("button", { name: /Expand Note|Expand ↑/i });
    if (await expand.isVisible().catch(() => false)) {
      await expand.click();
    }
    await expect(page.getByText(/Varanus komodoensis/i).first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/Story\./i).first()).toBeVisible();
    const pill = page.getByTestId("mobile-species-pill");
    if (await pill.isVisible().catch(() => false)) {
      await pill.click();
      await expect(page.getByTestId("mobile-species-dossier")).toBeVisible();
      await expect(page.getByTestId("specimen-binomial")).toHaveText(/Varanus komodoensis/i);
    }
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "field-specs-komodo-reveal-390.png"),
      animations: "disabled",
    });
  });
});
