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
        dragGuardMs: 500,
        pinchGuardMs: 500,
        inertiaSensitivity: 0.7,
        startOnTodaysGlobe: false,
      }),
    );
  });
}

async function waitForDrawerSettled(page: Page) {
  const drawer = page.getByTestId("site-nav-drawer");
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

async function openSiteMenu(page: Page, via: "click" | "script" = "click") {
  if (via === "script") {
    await page.getByTestId("header-menu").evaluate((button) => (button as HTMLButtonElement).click());
  } else {
    await page.getByTestId("header-menu").click();
  }
  await expect(page.getByRole("dialog", { name: "Wallacea" })).toBeVisible();
  await waitForDrawerSettled(page);
}

async function assertOverlayChrome(page: Page, width: number, height: number) {
  const drawer = page.getByTestId("site-nav-drawer");
  const close = page.getByTestId("drawer-close");
  const header = page.locator("header.ds-header");
  await expect(close).toBeVisible();
  await expect(drawer.getByRole("link", { name: "Wallacea home" })).toHaveCount(0);
  await expect(page.getByTestId("download-for-flight")).toBeVisible();
  await expect(drawer.getByRole("link", { name: /^Home\b/ })).toBeVisible();

  const metrics = await drawer.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return {
      top: box.top,
      bottom: box.bottom,
      left: box.left,
      right: box.right,
      borderTop: style.borderTopWidth,
      borderRight: style.borderRightWidth,
      borderBottom: style.borderBottomWidth,
      borderLeft: style.borderLeftWidth,
    };
  });
  expect(metrics.top).toBeLessThanOrEqual(0.5);
  expect(metrics.left).toBeLessThanOrEqual(0.5);
  expect(metrics.bottom).toBeGreaterThanOrEqual(height - 1);
  expect(metrics.right).toBeLessThan(width);
  expect(metrics.borderTop).toBe("0px");
  expect(metrics.borderBottom).toBe("0px");
  expect(metrics.borderLeft).toBe("0px");
  expect(metrics.borderRight).toBe("1px");

  const headerBox = await header.boundingBox();
  const drawerBox = await drawer.boundingBox();
  const closeBox = await close.boundingBox();
  expect(headerBox).toBeTruthy();
  expect(drawerBox).toBeTruthy();
  expect(closeBox).toBeTruthy();
  expect(drawerBox!.y).toBeLessThanOrEqual(headerBox!.y + 0.5);
  expect(closeBox!.height).toBeGreaterThanOrEqual(44);
  expect(closeBox!.width).toBeGreaterThanOrEqual(44);
  expect(closeBox!.y).toBeGreaterThanOrEqual(0);
  expect(closeBox!.y + closeBox!.height).toBeLessThanOrEqual(height + 1);

  const coveringHeader = await page.evaluate(() => {
    const headerEl = document.querySelector("header.ds-header");
    const drawerEl = document.querySelector("[data-testid='site-nav-drawer']");
    if (!headerEl || !drawerEl) return false;
    const headerBox = headerEl.getBoundingClientRect();
    const hit = document.elementFromPoint(headerBox.left + 12, headerBox.top + headerBox.height / 2);
    return Boolean(hit && drawerEl.contains(hit));
  });
  expect(coveringHeader).toBeTruthy();
}

test.describe("Mobile menu overlay drawer", () => {
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 375, height: 667 },
    { width: 390, height: 844 },
    { width: 430, height: 932 },
    { width: 844, height: 390 },
  ] as const) {
    test(`covers the header and keeps close reachable at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await seedFresh(page);
      await page.setViewportSize(viewport);
      await page.goto("/");
      await openSiteMenu(page);
      await assertOverlayChrome(page, viewport.width, viewport.height);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Wallacea" })).toHaveCount(0);
      await expect(page.getByTestId("header-menu")).toBeFocused();
    });
  }

  test("iOS-like scroll lock keeps the close control visible while the list scrolls", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, 520));
    await expect.poll(async () => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
    const scrollBefore = await page.evaluate(() => window.scrollY);

    await openSiteMenu(page, "script");
    await expect.poll(async () => page.evaluate(() => document.body.style.position)).toBe("fixed");
    await expect.poll(async () => page.evaluate(() => document.body.style.top)).toBe(`-${scrollBefore}px`);

    const close = page.getByTestId("drawer-close");
    await expect(close).toBeVisible();
    const closeBefore = await close.boundingBox();
    expect(closeBefore).toBeTruthy();

    await page.getByTestId("drawer-scroll").evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    await expect
      .poll(async () => page.getByTestId("drawer-scroll").evaluate((el) => el.scrollTop))
      .toBeGreaterThan(40);

    await expect(close).toBeVisible();
    const closeAfter = await close.boundingBox();
    expect(closeAfter).toBeTruthy();
    expect(Math.abs(closeAfter!.y - closeBefore!.y)).toBeLessThanOrEqual(1);
    expect(closeAfter!.y).toBeGreaterThanOrEqual(0);
    expect(closeAfter!.y + closeAfter!.height).toBeLessThanOrEqual(844);

    const locked = await page.evaluate(() => ({
      bodyPosition: document.body.style.position,
      htmlOverflow: document.documentElement.style.overflow,
      pageScroll: window.scrollY,
    }));
    expect(locked.bodyPosition).toBe("fixed");
    expect(locked.htmlOverflow).toBe("hidden");
    expect(locked.pageScroll).toBe(0);

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Wallacea" })).toHaveCount(0);
    await expect
      .poll(async () => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(Math.max(200, scrollBefore - 40));
    await expect.poll(async () => page.evaluate(() => document.body.style.position)).not.toBe("fixed");
  });

  test("scrim tap and swipe-left both close the overlay", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await openSiteMenu(page);

    await page.mouse.click(370, 420);
    await expect(page.getByRole("dialog", { name: "Wallacea" })).toHaveCount(0);

    await openSiteMenu(page);
    const drawer = page.getByTestId("site-nav-drawer");
    const box = await drawer.boundingBox();
    expect(box).toBeTruthy();
    const startX = box!.x + box!.width * 0.55;
    const startY = box!.y + Math.min(220, box!.height * 0.4);
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX - 90, startY, { steps: 8 });
    await page.mouse.up();
    await expect(page.getByRole("dialog", { name: "Wallacea" })).toHaveCount(0);
  });
});
