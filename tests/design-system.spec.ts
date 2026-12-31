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
      }),
    );
  });
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  );
  expect(overflow).toBeFalsy();
}

async function assertButtonsHavePointer(page: Page) {
  const bad = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll("button, a[href], [role='button']")];
    return nodes
      .filter((node) => {
        const style = getComputedStyle(node);
        if (style.display === "none" || style.visibility === "hidden") return false;
        if ((node as HTMLButtonElement).disabled) return false;
        return style.cursor !== "pointer";
      })
      .slice(0, 8)
      .map((node) => `${node.tagName}:${(node.textContent || "").trim().slice(0, 40)}`);
  });
  expect(bad, `controls missing cursor:pointer: ${bad.join(", ")}`).toEqual([]);
}

test.describe("Field Atlas design system", () => {
  test("home Daily 5 CTA sits above the fold on a 390x844 phone", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const cta = page.getByRole("link", { name: /Play Today's 5/ });
    await expect(cta).toBeVisible();
    const box = await cta.boundingBox();
    expect(box).toBeTruthy();
    expect(box!.y + box!.height).toBeLessThanOrEqual(844);
    await expect(page.getByTestId("home-daily-hero")).toBeVisible();
    await expect(page.getByTestId("flight-download-card")).toHaveCount(0);
    await assertNoHorizontalOverflow(page);
  });

  test("guest home collapses empty stats into one compact line", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByTestId("home-guest-progress")).toBeVisible();
    await expect(page.locator(".ds-stat-label", { hasText: "BEST DAILY" })).toHaveCount(0);
    await expect(page.getByText("TODAY'S 5 ROUNDS")).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Play Today's 5/ })).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });

  test("home stat labels stay fully visible at 320px once scores exist", async ({ page }) => {
    await seedFresh(page);
    await page.addInitScript(() => {
      window.localStorage.setItem(
        "biotap:v1:stats",
        JSON.stringify({
          streak: { current: 2, best: 2, lastCompletedDate: null },
          totalRuns: 2,
          totalPerfects: 0,
          bestDailyScore: 640,
          birdsRuns: 0,
        }),
      );
    });
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto("/");
    const label = page.locator(".ds-stat-label", { hasText: "BEST DAILY" });
    await expect(label).toBeVisible();
    const clipped = await label.evaluate((node) => node.scrollWidth > node.clientWidth + 1);
    expect(clipped).toBeFalsy();
    await assertNoHorizontalOverflow(page);
  });

  test("mobile menu sits on the top-left and opens the field journal", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const menu = page.getByTestId("header-menu");
    const brand = page.getByRole("link", { name: /BioTap/ }).first();
    const menuBox = await menu.boundingBox();
    const brandBox = await brand.boundingBox();
    expect(menuBox).toBeTruthy();
    expect(brandBox).toBeTruthy();
    expect(menuBox!.x).toBeLessThan(brandBox!.x);
    expect(menuBox!.width).toBeGreaterThanOrEqual(44);
    expect(menuBox!.height).toBeGreaterThanOrEqual(44);
    await menu.click();
    await expect(page.getByRole("dialog", { name: "BioTap" })).toBeVisible();
    await expect(page.getByTestId("download-for-flight")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
  });

  for (const width of [320, 390, 768, 1024, 1440] as const) {
    test(`core pages stay within ${width}px without overflow`, async ({ page }) => {
      await seedFresh(page);
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
      for (const path of ["/", "/play", "/atlas", "/profile"] as const) {
        await page.goto(path, { waitUntil: "domcontentloaded" });
        await page.locator("h1").first().waitFor();
        await assertNoHorizontalOverflow(page);
        await assertButtonsHavePointer(page);
      }
    });
  }
});
