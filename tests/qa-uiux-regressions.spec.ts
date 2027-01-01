import { expect, test, type Page } from "./biotap-test";

async function seedFresh(page: Page) {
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
    window.localStorage.removeItem("biotap:v1:playSession");
  });
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  );
  expect(overflow).toBeFalsy();
}

async function boxOf(page: Page, locator: ReturnType<Page["getByTestId"]>) {
  await expect(locator).toBeVisible();
  await expect
    .poll(async () => {
      const next = await locator.boundingBox();
      return Boolean(next && next.width > 0 && next.height > 0);
    })
    .toBe(true);
  const box = await locator.boundingBox();
  expect(box).toBeTruthy();
  return box!;
}

test.describe("QA UI/UX regressions", () => {
  for (const viewport of [
    { width: 360, height: 780 },
    { width: 390, height: 844 },
  ] as const) {
    test(`mobile chrome and home rounds stay tappable at ${viewport.width}px`, async ({ page }) => {
      await seedFresh(page);
      await page.setViewportSize(viewport);
      await page.goto("/");
      await expect(page.getByTestId("header-play")).toBeVisible();
      const play = await boxOf(page, page.getByTestId("header-play"));
      expect(play.height).toBeGreaterThanOrEqual(44);
      expect(play.width).toBeGreaterThanOrEqual(44);

      await expect(page.getByTestId("home-guest-progress")).toBeVisible();
      const dailyCta = page.getByRole("link", { name: /Play Today's 5/ });
      await expect(dailyCta).toBeVisible();
      const dailyBox = await dailyCta.boundingBox();
      expect(dailyBox).toBeTruthy();
      expect(dailyBox!.height).toBeGreaterThanOrEqual(44);

      await page.getByTestId("header-menu").click();
      const drawer = page.getByRole("dialog", { name: "Wallacea" });
      await expect(drawer).toBeVisible();
      await expect(drawer.getByRole("link", { name: /Rankings/ })).toBeVisible();
      await expect(drawer.getByRole("button", { name: "Close menu" })).toHaveCount(1);
      await expect(drawer.getByRole("link", { name: "Wallacea home" })).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Wallacea" })).toHaveCount(0);
      await assertNoHorizontalOverflow(page);
    });
  }

  test("atlas All chips, search, and footer links meet 44px targets", async ({ page }) => {
    await seedFresh(page);
    await page.addInitScript(() => {
      window.localStorage.setItem(
        "biotap:v1:atlas",
        JSON.stringify([
          {
            speciesId: "snow-leopard",
            discoveredAt: "2026-12-22T12:00:00.000Z",
            bestPercent: 90,
            bestPoints: 90,
            timesSeen: 1,
            lastMode: "daily",
          },
        ]),
      );
    });
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/atlas");
    await expect(page.getByRole("heading", { name: "Field Atlas" })).toBeVisible();

    const allChips = page.getByRole("button", { name: "All", exact: true });
    await expect(allChips).toHaveCount(3);
    for (const chip of await allChips.all()) {
      const box = await chip.boundingBox();
      expect(box).toBeTruthy();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }

    await page.getByTestId("atlas-species-search").fill("snow leopard");
    await expect(page.getByTestId("atlas-species-row-snow-leopard")).toBeVisible();
    await expect(page.getByTestId("atlas-species-row-red-kangaroo")).toHaveCount(0);

    const birds = page.getByRole("contentinfo").getByRole("link", { name: "Birds" });
    const gbif = page.getByRole("contentinfo").getByRole("link", { name: "GBIF" });
    for (const link of [birds, gbif]) {
      const box = await link.boundingBox();
      expect(box).toBeTruthy();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
    await assertNoHorizontalOverflow(page);
  });

  test("play HUD, species pill, and Why Here miss copy stay usable at 360px", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/play?specimen=snow-leopard");
    await expect(page.getByTestId("mobile-species-dossier")).toBeVisible();
    for (const id of ["play-menu-button", "play-guide-button"] as const) {
      const box = await boxOf(page, page.getByTestId(id));
      expect(box.height, id).toBeGreaterThanOrEqual(44);
    }
    await page.getByTestId("place-pin-cta").click();
    await expect(page.getByTestId("mobile-species-pill")).toBeVisible();
    const pill = await boxOf(page, page.getByTestId("mobile-species-pill"));
    expect(pill.height).toBeGreaterThanOrEqual(44);

    const canvas = page.locator('[data-testid="play-globe-frame"] canvas').first();
    await canvas.waitFor();
    const globe = await canvas.boundingBox();
    expect(globe).toBeTruthy();
    await page.mouse.click(globe!.x + globe!.width * 0.18, globe!.y + globe!.height * 0.22);
    await expect(page.getByTestId("why-here-beat")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("why-here-question")).toHaveText(
      /Why does the Snow Leopard (thrive here|live where it does)\?/,
    );
    const skip = await boxOf(page, page.getByTestId("why-here-skip"));
    expect(skip.height).toBeGreaterThanOrEqual(44);
    await assertNoHorizontalOverflow(page);
  });

  test("desktop Field Guide dismisses from the backdrop and Rankings is in TopNav", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Rankings" })).toBeVisible();
    await page.goto("/play/daily");
    await page.getByTestId("play-guide-button").click();
    await expect(page.getByRole("heading", { name: "How to Read the Bare Planet" })).toBeVisible();
    await page.mouse.click(12, 12);
    await expect(page.getByRole("heading", { name: "How to Read the Bare Planet" })).toHaveCount(0);
    await page.getByRole("button", { name: "Focus Globe" }).click();
    const split = page.getByRole("button", { name: "Split View" });
    const chip = page.getByTestId("specimen-open");
    await expect(split).toBeVisible();
    await expect(chip).toBeVisible();
    const splitBox = await split.boundingBox();
    const chipBox = await chip.boundingBox();
    expect(splitBox).toBeTruthy();
    expect(chipBox).toBeTruthy();
    const overlapX = Math.min(splitBox!.x + splitBox!.width, chipBox!.x + chipBox!.width) - Math.max(splitBox!.x, chipBox!.x);
    const overlapY = Math.min(splitBox!.y + splitBox!.height, chipBox!.y + chipBox!.height) - Math.max(splitBox!.y, chipBox!.y);
    expect(overlapX <= 0 || overlapY <= 0).toBeTruthy();
    await assertNoHorizontalOverflow(page);
  });

  test("profile archive days and rankings stay within a 360px viewport", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/profile");
    await expect(page.getByTestId("archive-calendar")).toBeVisible();
    const day = page.getByRole("button", { name: /unplayed past day/i }).first();
    const dayBox = await day.boundingBox();
    expect(dayBox).toBeTruthy();
    expect(dayBox!.height).toBeGreaterThanOrEqual(44);
    expect(dayBox!.width).toBeGreaterThanOrEqual(44);
    for (const label of ["Streak", "Species", "Expeditions"] as const) {
      const node = page.getByLabel("Career totals").getByText(label, { exact: false }).first();
      const clip = await node.evaluate((el) => {
        const target = el instanceof HTMLElement ? el : el.parentElement;
        return {
          text: (target?.textContent || "").trim(),
          overflow: Boolean(target && target.scrollWidth > target.clientWidth + 1),
        };
      });
      expect(clip.overflow, `${clip.text} clipped`).toBeFalsy();
    }

    await page.goto("/rankings");
    await expect(page.getByRole("heading", { name: "Rankings" })).toBeVisible();
    const selectedTab = page.getByRole("tab", { name: "Individuals" });
    await expect(selectedTab).toHaveAttribute("aria-selected", "true");
    const selectedBg = await selectedTab.evaluate((el) => getComputedStyle(el).backgroundColor);
    const idleBg = await page.getByRole("tab", { name: "Groups" }).evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(selectedBg).not.toBe(idleBg);
    await page.getByRole("tab", { name: "Groups" }).click();
    const groupsTab = page.getByRole("tab", { name: "Groups" });
    await expect(groupsTab).toHaveAttribute("aria-selected", "true");
    await groupsTab.hover();
    const hoveredSelectedBg = await groupsTab.evaluate((el) => getComputedStyle(el).backgroundColor);
    const idleIndividualsBg = await page.getByRole("tab", { name: "Individuals" }).evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(hoveredSelectedBg).not.toBe(idleIndividualsBg);
    await assertNoHorizontalOverflow(page);

    await page.goto("/groups");
    await expect(page.getByRole("heading", { name: "Groups", exact: true })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.goto("/birds");
    await expect(page.getByTestId("play-top-hud")).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });

  test("far-miss reveal frames the pin and native range", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/play?specimen=greater-roadrunner");
    await expect(page.getByTestId("mobile-species-dossier")).toBeVisible();
    await page.getByTestId("place-pin-cta").click();
    const canvas = page.locator('[data-testid="play-globe-frame"] canvas').first();
    await canvas.waitFor();
    await page.waitForFunction(() => Boolean((document.querySelector(".maplibregl-map") as HTMLElement & { biotapMap?: unknown })?.biotapMap));
    const globe = await canvas.boundingBox();
    expect(globe).toBeTruthy();
    await page.mouse.click(globe!.x + globe!.width * 0.52, globe!.y + globe!.height * 0.42);
    await expect(page.getByTestId("why-here-beat")).toBeVisible({ timeout: 20_000 });
    await page.getByTestId("why-here-skip").click();
    await expect(page.getByTestId("field-note-sheet")).toBeVisible();
    await expect
      .poll(async () =>
        page.evaluate(() => {
          const map = (document.querySelector(".maplibregl-map") as HTMLElement & {
            biotapMap?: { getCenter: () => { lng: number; lat: number } };
          })?.biotapMap;
          return map?.getCenter().lng ?? 0;
        }),
      )
      .toBeLessThan(-20);
  });
});
