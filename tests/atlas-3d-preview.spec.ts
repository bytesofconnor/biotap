import { expect, test, type Page } from "./biotap-test";

const MODEL_SPECIES = [
  { speciesId: "snowy-owl", discoveredAt: "2026-12-22T12:00:00.000Z", bestPercent: 90, bestPoints: 90, timesSeen: 1, lastMode: "daily" },
  { speciesId: "walrus", discoveredAt: "2026-12-22T12:00:00.000Z", bestPercent: 88, bestPoints: 88, timesSeen: 1, lastMode: "daily" },
  { speciesId: "african-grey-parrot", discoveredAt: "2026-12-22T12:00:00.000Z", bestPercent: 85, bestPoints: 85, timesSeen: 1, lastMode: "daily" },
  { speciesId: "whale-shark", discoveredAt: "2026-12-22T12:00:00.000Z", bestPercent: 92, bestPoints: 92, timesSeen: 1, lastMode: "daily" },
] as const;

async function seedAtlas(page: Page) {
  await page.addInitScript((atlas) => {
    window.localStorage.setItem("biotap:e2e:specimens3d", "1");
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    window.localStorage.setItem("biotap:v1:atlas", JSON.stringify(atlas));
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
  }, MODEL_SPECIES);
}

test.describe("Atlas 3D preview spacing and modal", () => {
  test("binomial and 3D Preview badge keep a non-zero gap without overflow on phone", async ({ page }) => {
    await seedAtlas(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas");
    await expect(page.getByTestId("atlas-species-row-walrus")).toBeVisible();

    for (const entry of MODEL_SPECIES) {
      const meta = page.getByTestId(`atlas-species-meta-${entry.speciesId}`);
      const badge = page.getByTestId(`atlas-3d-badge-${entry.speciesId}`);
      await expect(badge).toBeVisible();
      const metaBox = await meta.boundingBox();
      const badgeBox = await badge.boundingBox();
      expect(metaBox && badgeBox).toBeTruthy();
      // Badge stays inside the meta row (no horizontal overflow past the card text column).
      expect(badgeBox!.x + badgeBox!.width).toBeLessThanOrEqual(metaBox!.x + metaBox!.width + 1);

      const gap = await meta.evaluate((node) => {
        const style = window.getComputedStyle(node);
        const gapX = Number.parseFloat(style.columnGap || style.gap || "0");
        return Number.isFinite(gapX) ? gapX : 0;
      });
      expect(gap).toBeGreaterThanOrEqual(8);
    }
  });

  test("clicking a 3D species opens the interactive preview and closes via button and Escape", async ({ page }) => {
    await seedAtlas(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas");

    const row = page.getByTestId("atlas-species-row-walrus");
    await expect(row).toBeVisible();
    await row.focus();
    await row.click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(page.getByRole("heading", { name: "Walrus" })).toBeVisible();
    await expect(page.getByTestId("atlas-species-3d")).toBeVisible();
    await expect(page.getByTestId("specimen-3d-host")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("atlas-specimen-view-toggle")).toBeVisible();
    await expect(page.getByTestId("atlas-species-handle")).toBeVisible();
    const close = page.getByTestId("atlas-species-close");
    const closeBox = await close.boundingBox();
    expect(closeBox!.width).toBeGreaterThanOrEqual(44);
    expect(closeBox!.height).toBeGreaterThanOrEqual(44);

    const dialogBox = await dialog.boundingBox();
    expect(dialogBox).toBeTruthy();
    expect(dialogBox!.width).toBeLessThanOrEqual(390);
    expect(dialogBox!.x).toBeGreaterThanOrEqual(-1);

    await page.getByTestId("atlas-species-close").click();
    await expect(dialog).toHaveCount(0);
    await expect(row).toBeFocused();

    await row.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(row).toBeFocused();
  });

  test("swipe down on the species header dismisses, while a 3D drag does not", async ({ page }) => {
    await seedAtlas(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas");
    await page.getByTestId("atlas-species-row-walrus").click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId("specimen-3d-host")).toBeVisible({ timeout: 20_000 });

    const viewer = page.getByTestId("specimen-3d-host");
    await expect
      .poll(async () => {
        const box = await viewer.boundingBox();
        return Boolean(box && box.width > 0 && box.height > 0);
      })
      .toBe(true);
    const viewerBox = await viewer.boundingBox();
    expect(viewerBox).toBeTruthy();
    await page.mouse.move(viewerBox!.x + viewerBox!.width / 2, viewerBox!.y + 24);
    await page.mouse.down();
    await page.mouse.move(viewerBox!.x + viewerBox!.width / 2, viewerBox!.y + 140, { steps: 8 });
    await page.mouse.up();
    await expect(dialog).toBeVisible();

    const header = page.getByTestId("atlas-species-dismiss");
    await expect
      .poll(async () => {
        const next = await header.boundingBox();
        return Boolean(next && next.width > 0 && next.height > 0);
      })
      .toBe(true);
    const box = await header.boundingBox();
    expect(box).toBeTruthy();
    const startX = box!.x + box!.width / 2;
    const startY = box!.y + 16;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX, startY + 120, { steps: 10 });
    await page.mouse.up();
    await expect(dialog).toHaveCount(0);
  });

  test("desktop list and modal stay within the viewport", async ({ page }) => {
    await seedAtlas(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/atlas");
    await expect(page.getByTestId("atlas-species-row-snowy-owl")).toBeVisible();
    await page.getByTestId("atlas-species-row-snowy-owl").click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId("atlas-species-3d")).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box).toBeTruthy();
    expect(box!.x + box!.width).toBeLessThanOrEqual(1280 + 1);
    expect(box!.y + box!.height).toBeLessThanOrEqual(800 + 1);
  });

  for (const width of [360, 390] as const) {
    test(`species modal uses one sheet scroll and equal 3D/Photo toggle at ${width}px`, async ({ page }) => {
      await seedAtlas(page);
      await page.setViewportSize({ width, height: 740 });
      await page.goto("/atlas");
      await page.getByTestId("atlas-species-row-african-grey-parrot").click();

      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      const toggle = page.getByTestId("atlas-specimen-view-toggle");
      const modelBtn = toggle.getByRole("button", { name: "3D" });
      const photoBtn = toggle.getByRole("button", { name: "Photo" });
      await expect(modelBtn).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByTestId("specimen-3d-host")).toBeVisible({ timeout: 20_000 });
      const modelBox = await modelBtn.boundingBox();
      const photoBox = await photoBtn.boundingBox();
      expect(modelBox && photoBox).toBeTruthy();
      expect(Math.abs(modelBox!.width - photoBox!.width)).toBeLessThanOrEqual(1.5);

      const nested = await dialog.evaluate((node) => {
        const scrollers = [...node.querySelectorAll<HTMLElement>("*")].filter((el) => {
          const style = window.getComputedStyle(el);
          return /(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1;
        });
        return scrollers.map((el) => el.getAttribute("data-testid") ?? el.className);
      });
      expect(nested.every((id) => id === "atlas-species-sheet" || String(id).includes("atlas-species-sheet"))).toBeTruthy();

      const copy = page.getByTestId("atlas-species-copy");
      await expect(copy).toContainText("Flocks roost together");
      const copyOverflow = await copy.evaluate((el) => window.getComputedStyle(el).overflowY);
      expect(copyOverflow === "visible" || copyOverflow === "clip").toBeTruthy();

      await page.getByTestId("atlas-species-sheet").evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
      await expect(page.getByTestId("atlas-species-close")).toBeVisible();
      await expect(page.getByRole("heading", { name: "African Grey Parrot" })).toBeVisible();
      await expect(copy).toBeVisible();

      const canvas = page.getByTestId("specimen-3d-canvas");
      if (await canvas.count()) {
        await expect(canvas).toHaveCSS("touch-action", "pan-y");
      }

      const dialogBox = await dialog.boundingBox();
      expect(dialogBox).toBeTruthy();
      expect(dialogBox!.width).toBeLessThanOrEqual(width + 1);
      await expect(toggle).toBeVisible();
    });
  }

  test("mobile species list uses page scroll instead of a clipped inner pane", async ({ page }) => {
    await seedAtlas(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas");
    const list = page.getByTestId("atlas-species-list");
    const scroll = page.getByTestId("atlas-species-list-scroll");
    await list.scrollIntoViewIfNeeded();
    await expect(page.getByRole("heading", { name: "SPECIES" })).toBeVisible();
    const overflowY = await scroll.evaluate((el) => window.getComputedStyle(el).overflowY);
    expect(overflowY === "visible" || overflowY === "clip").toBeTruthy();
    const first = page.getByTestId("atlas-species-row-snowy-owl");
    const firstBox = await first.boundingBox();
    const listBox = await list.boundingBox();
    expect(firstBox && listBox).toBeTruthy();
    expect(firstBox!.y).toBeGreaterThanOrEqual(listBox!.y + 8);
  });
});
