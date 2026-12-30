import { expect, test, type Page } from "./biotap-test";

async function seedAtlas(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    window.localStorage.setItem(
      "biotap:v1:atlas",
      JSON.stringify([
        {
          speciesId: "red-kangaroo",
          discoveredAt: "2026-12-22T12:00:00.000Z",
          bestPercent: 90,
          bestPoints: 90,
          timesSeen: 1,
          lastMode: "daily",
        },
        {
          speciesId: "blue-whale",
          discoveredAt: "2026-12-22T12:00:00.000Z",
          bestPercent: 80,
          bestPoints: 80,
          timesSeen: 1,
          lastMode: "daily",
        },
      ]),
    );
  });
}

async function overflowWidth(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

async function waitForGuideSheetSettled(page: Page) {
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveClass(/is-shown/);
  const viewport = page.viewportSize();
  expect(viewport).toBeTruthy();
  await expect
    .poll(async () => {
      const box = await dialog.boundingBox();
      if (!box) return false;
      return box.y >= 0 && box.y + box.height <= viewport!.height + 1;
    })
    .toBe(true);
  return dialog;
}

test.describe("Atlas field guide and globe jump", () => {
  test("info buttons, active strip, and sheet stay tappable at 390px", async ({ page }) => {
    await seedAtlas(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas");
    await expect(page.getByRole("heading", { name: "Field Atlas" })).toBeVisible();

    const info = page.getByTestId("atlas-info-realm");
    await expect(info).toBeVisible();
    const infoBox = await info.boundingBox();
    expect(infoBox).toBeTruthy();
    expect(infoBox!.width).toBeGreaterThanOrEqual(44);
    expect(infoBox!.height).toBeGreaterThanOrEqual(44);
    expect(await info.evaluate((node) => getComputedStyle(node).cursor)).toBe("pointer");
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);
    const card = await page.getByRole("heading", { name: "Field Atlas" }).evaluate((node) => {
      const box = node.closest(".topo-card")?.getBoundingClientRect();
      return box ? { left: box.left, right: box.right } : null;
    });
    expect(card).toBeTruthy();
    expect(card!.left).toBeGreaterThanOrEqual(0);
    expect(card!.right).toBeLessThanOrEqual(390);

    await page.getByRole("button", { name: "Australasian" }).click();
    const strip = page.getByTestId("atlas-active-strip");
    await expect(strip).toContainText("Australasian:");
    const stripBox = await strip.boundingBox();
    expect(stripBox!.x).toBeGreaterThanOrEqual(0);
    expect(stripBox!.x + stripBox!.width).toBeLessThanOrEqual(390);
    const learn = strip.getByRole("button", { name: /Learn more/ });
    const learnBox = await learn.boundingBox();
    expect(learnBox!.height).toBeGreaterThanOrEqual(44);
    expect(await learn.evaluate((node) => getComputedStyle(node).cursor)).toBe("pointer");

    const before = await page.evaluate(() => window.scrollY);
    await info.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveClass(/is-shown/);
    await expect(page.getByTestId("atlas-guide-back")).toBeVisible();
    const backBox = await page.getByTestId("atlas-guide-back").boundingBox();
    expect(backBox!.width).toBeGreaterThanOrEqual(44);
    expect(backBox!.height).toBeGreaterThanOrEqual(44);
    await expect(page.getByTestId("atlas-jump-pill")).toHaveCount(0);
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(info).toBeFocused();
    const after = await page.evaluate(() => window.scrollY);
    expect(Math.abs(after - before)).toBeLessThanOrEqual(2);
  });

  test("Learn more on Birds keeps the guide header and Birds card inside 390x844", async ({ page }) => {
    await seedAtlas(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas");
    await expect(page.getByRole("heading", { name: "Field Atlas" })).toBeVisible();

    await page.getByRole("button", { name: "Birds", exact: true }).scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: "Birds", exact: true }).click();
    const strip = page.getByTestId("atlas-active-strip");
    await expect(strip).toContainText("Birds:");
    await strip.getByRole("button", { name: /Learn more about Birds/ }).click();

    const dialog = await waitForGuideSheetSettled(page);
    const header = page.getByRole("heading", { name: "Taxon" });
    const close = page.getByTestId("atlas-guide-close");
    const birds = page.getByTestId("atlas-guide-card-Birds");
    await expect(header).toBeVisible();
    await expect(close).toBeVisible();
    await expect(birds).toBeVisible();
    await expect(birds).toContainText("Birds");

    for (const locator of [dialog, header, close, birds]) {
      const box = await locator.boundingBox();
      expect(box).toBeTruthy();
      expect(box!.y).toBeGreaterThanOrEqual(0);
      expect(box!.y + box!.height).toBeLessThanOrEqual(844);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(390);
    }
    const closeBox = await close.boundingBox();
    expect(closeBox!.width).toBeGreaterThanOrEqual(44);
    expect(closeBox!.height).toBeGreaterThanOrEqual(44);
    expect(await close.evaluate((node) => getComputedStyle(node).cursor)).toBe("pointer");
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);

    await page.locator(".atlas-guide-overlay").click({ position: { x: 12, y: 12 } });
    await expect(dialog).toHaveCount(0);
  });

  test("swipe down on the field guide header dismisses the sheet", async ({ page }) => {
    await seedAtlas(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas");
    await page.getByTestId("atlas-info-taxon").click();
    const dialog = await waitForGuideSheetSettled(page);
    const header = page.getByTestId("atlas-guide-dismiss");
    const box = await header.boundingBox();
    expect(box).toBeTruthy();
    const startX = box!.x + box!.width / 2;
    const startY = box!.y + 18;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX, startY + 120, { steps: 10 });
    await page.mouse.up();
    await expect(dialog).toHaveCount(0);
  });

  test("jump pill appears only past the globe on a phone and frames once", async ({ page }) => {
    await seedAtlas(page);
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/atlas");
    await expect(page.getByTestId("atlas-globe-stage")).toBeVisible();
    await expect(page.getByTestId("atlas-jump-pill")).toHaveCount(0);
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);

    await page.getByRole("button", { name: "Australasian" }).click();
    const info = page.getByTestId("atlas-info-realm");
    const infoBox = await info.boundingBox();
    expect(infoBox!.x + infoBox!.width).toBeLessThanOrEqual(360);
    const stripBox = await page.getByTestId("atlas-active-strip").boundingBox();
    expect(stripBox!.x + stripBox!.width).toBeLessThanOrEqual(360);
    await page.getByText("REALM MASTERY").scrollIntoViewIfNeeded();
    const pill = page.getByTestId("atlas-jump-pill");
    await expect(pill).toBeVisible();
    await expect(pill).toHaveText("View 1 species on globe ↑");
    const pillBox = await pill.boundingBox();
    expect(pillBox!.height).toBeGreaterThanOrEqual(44);
    expect(await pill.evaluate((node) => getComputedStyle(node).cursor)).toBe("pointer");

    await expect
      .poll(() =>
        page.evaluate(() => Boolean((document.querySelector(".maplibregl-map") as HTMLElement & { biotapMap?: unknown })?.biotapMap)),
      )
      .toBe(true);
    await page.evaluate(() => {
      const host = document.querySelector(".maplibregl-map") as HTMLElement & {
        biotapMap?: { easeTo: (...args: unknown[]) => void; fitBounds: (...args: unknown[]) => void };
      };
      const map = host?.biotapMap;
      if (!map) throw new Error("Atlas globe map is not ready");
      const record = (name: "easeTo" | "fitBounds") => {
        const original = map[name].bind(map);
        map[name] = (...args: unknown[]) => {
          (window as unknown as { __atlasFlights?: number }).__atlasFlights =
            ((window as unknown as { __atlasFlights?: number }).__atlasFlights ?? 0) + 1;
          return original(...args);
        };
      };
      record("easeTo");
      record("fitBounds");
    });

    await pill.click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThanOrEqual(2);
    await expect(page.getByTestId("top-nav-pills").getByRole("link", { name: "BioTap BioTap" })).toBeVisible();
    await expect(page.getByTestId("header-play")).toBeVisible();
    await expect(page.getByTestId("header-menu")).toBeVisible();
    const headerBox = await page.locator("header").first().boundingBox();
    expect(headerBox).toBeTruthy();
    expect(headerBox!.y).toBeGreaterThanOrEqual(0);
    expect(headerBox!.y + headerBox!.height).toBeLessThanOrEqual(780);
    await expect(page.getByTestId("atlas-globe-stage")).toBeInViewport();
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __atlasFlights?: number }).__atlasFlights ?? 0))
      .toBeGreaterThan(0);
    const flights = await page.evaluate(() => (window as unknown as { __atlasFlights?: number }).__atlasFlights ?? 0);
    await page.getByRole("button", { name: "Oceanic" }).click();
    await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    const afterChip = await page.evaluate(() => (window as unknown as { __atlasFlights?: number }).__atlasFlights ?? 0);
    expect(afterChip).toBe(flights);
  });

  test("desktop keeps the globe beside filters and hides the jump pill", async ({ page }) => {
    await seedAtlas(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/atlas");
    await page.getByText("REALM MASTERY").scrollIntoViewIfNeeded();
    await expect(page.getByTestId("atlas-jump-pill")).toHaveCount(0);
    const stage = await page.getByTestId("atlas-globe-stage").boundingBox();
    const heading = await page.getByRole("heading", { name: "Field Atlas" }).boundingBox();
    expect(stage && heading).toBeTruthy();
    expect(heading!.x).toBeGreaterThan(stage!.x + stage!.width - 8);
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);
  });
});
