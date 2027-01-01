import { expect, test, type Page } from "./biotap-test";
import fs from "node:fs";

const ARTIFACTS = "/opt/cursor/artifacts";
// Artifact screenshots are for local/agent review. GitHub Actions runners do
// not have /opt/cursor/artifacts, and Chromium can fail Page.captureScreenshot
// on the atlas globe even after the layout assertions have already passed.
const CAPTURE_ARTIFACTS = process.env.CAPTURE_ARTIFACTS === "1";

async function seedFresh(page: Page) {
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
  });
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBeFalsy();
}

async function assertUniqueMarkIds(page: Page) {
  const ids = await page.evaluate(() =>
    [...document.querySelectorAll("[id]")].map((node) => node.id).filter(Boolean),
  );
  expect(new Set(ids).size).toBe(ids.length);
}

async function assertDockedDrawer(page: Page, testId: string, width: number) {
  const metrics = await page.getByTestId(testId).evaluate((el) => {
    const box = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return {
      x: box.x,
      right: box.right,
      borderLeft: style.borderLeftWidth,
      borderRight: style.borderRightWidth,
      radius: style.borderRadius,
    };
  });
  expect(metrics.x).toBeGreaterThanOrEqual(-0.5);
  expect(metrics.x).toBeLessThanOrEqual(0.5);
  expect(metrics.right).toBeLessThanOrEqual(width + 1);
  expect(metrics.borderLeft).toBe("0px");
  expect(metrics.borderRight).toBe("1px");
  expect(metrics.radius).toBe("0px");
}

async function waitForDrawerSettled(page: Page, testId: string) {
  const drawer = page.getByTestId(testId);
  await expect(drawer).toBeVisible();
  await expect
    .poll(async () =>
      drawer.evaluate((el) => {
        const box = el.getBoundingClientRect();
        const transform = getComputedStyle(el).transform;
        const settled = transform === "none" || transform === "matrix(1, 0, 0, 1, 0, 0)";
        return settled && box.x >= -0.5;
      }),
    )
    .toBe(true);
}

async function openSiteMenu(page: Page) {
  await page.getByTestId("header-menu").click();
  await expect(page.getByRole("dialog", { name: "Wallacea" })).toBeVisible();
  await waitForDrawerSettled(page, "site-nav-drawer");
}

async function captureArtifact(page: Page, filename: string) {
  if (!CAPTURE_ARTIFACTS) return;
  fs.mkdirSync(ARTIFACTS, { recursive: true });
  await page.screenshot({ path: `${ARTIFACTS}/${filename}` });
}

test.describe("Field Journal mobile drawer", () => {
  for (const width of [360, 390] as const) {
    test(`atlas and birds share the branded drawer at ${width}px`, async ({ page }) => {
      await seedFresh(page);
      await page.setViewportSize({ width, height: 844 });

      await page.goto("/atlas");
      await openSiteMenu(page);
      const atlasDrawer = page.getByRole("dialog", { name: "Wallacea" });
      await expect(atlasDrawer.getByText("FIELD EDITION")).toHaveCount(0);
      await expect(atlasDrawer.getByRole("link", { name: "Wallacea home" })).toHaveCount(0);
      await expect(atlasDrawer.getByTestId("drawer-close")).toBeVisible();
      await expect(atlasDrawer.getByTestId("field-status-strip")).toBeVisible();
      await expect(atlasDrawer.getByTestId("field-status-strip")).toContainText("0 day streak");
      await expect(atlasDrawer.getByTestId("field-status-strip")).toContainText("Trail Scribe");
      await expect(atlasDrawer.getByText(/0\/\d+ discovered · Start today's 5/)).toBeVisible();
      await expect(atlasDrawer.getByRole("link", { name: /Field Atlas/ })).toHaveAttribute("aria-current", "page");
      await expect(atlasDrawer.getByRole("link", { name: /Field Atlas/ })).toContainText("HERE");
      await expect(page.getByTestId("download-for-flight")).toBeVisible();
      await assertNoHorizontalOverflow(page);
      await assertUniqueMarkIds(page);
      await assertDockedDrawer(page, "site-nav-drawer", width);
      await captureArtifact(page, `field-journal-atlas-${width}.png`);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Wallacea" })).toHaveCount(0);

      await page.goto("/birds");
      await expect(page.getByTestId("play-menu-button")).toBeVisible();
      await page.getByTestId("play-menu-button").click();
      const birdsDrawer = page.getByTestId("play-nav-drawer");
      await waitForDrawerSettled(page, "play-nav-drawer");
      await expect(page.getByTestId("play-top-hud")).toBeVisible();
      await expect(birdsDrawer.getByRole("link", { name: /Birds/ })).toHaveAttribute("aria-current", "page");
      await expect(birdsDrawer.getByRole("link", { name: /Birds/ })).toContainText("HERE");
      await expect(birdsDrawer.getByRole("button", { name: "Field Guide" })).toBeVisible();
      await expect(birdsDrawer.getByText("FIELD EDITION")).toHaveCount(0);
      await expect(birdsDrawer.getByTestId("field-status-strip")).toBeVisible();
      await assertDockedDrawer(page, "play-nav-drawer", width);
      await assertNoHorizontalOverflow(page);
      await assertUniqueMarkIds(page);
      await captureArtifact(page, `field-journal-birds-${width}.png`);

      await birdsDrawer.getByRole("button", { name: "Field Guide" }).click();
      await expect(page.getByTestId("play-nav-menu")).toHaveCount(0);
      await expect(page.getByRole("heading", { name: "How to Read the Bare Planet" })).toBeVisible();
    });
  }

  test("desktop TopNav stays a horizontal pill row", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/atlas");
    await expect(page.getByTestId("header-menu")).toBeHidden();
    await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Play" })).toBeVisible();
    await expect(page.getByRole("dialog", { name: "Wallacea" })).toHaveCount(0);
    await captureArtifact(page, "field-journal-desktop-atlas.png");
  });
});
