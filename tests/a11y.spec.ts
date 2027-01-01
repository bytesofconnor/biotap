import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./biotap-test";

type AppRoute =
  | "/"
  | "/play"
  | "/play/daily"
  | "/birds"
  | "/atlas"
  | "/scan"
  | "/why"
  | "/profile"
  | "/groups"
  | "/rankings"
  | "/connections"
  | "/cousins";
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
] as const;
const BLOCKING = new Set(["serious", "critical", "moderate"]);

async function seed(page: Page) {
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
    window.localStorage.removeItem("biotap:v1:playSession");
  });
}

async function waitForRoute(page: Page, route: string) {
  if (route === "/play/daily" || route === "/birds") {
    const canvas = page.locator('[data-testid="play-globe-frame"] canvas, [data-testid="play-globe-stage"] canvas').first();
    const cta = page.getByTestId("place-pin-cta");
    await expect
      .poll(async () => (await canvas.isVisible().catch(() => false)) || (await cta.isVisible().catch(() => false)))
      .toBe(true);
    return;
  }
  await expect(page.locator("h1").first()).toBeVisible();
}

async function expectNoBlockingViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const blocking = results.violations.filter((violation) => BLOCKING.has(violation.impact ?? ""));
  expect(blocking, `${label}: ${blocking.map((item) => `${item.id} (${item.nodes.length})`).join(", ")}`).toEqual([]);
}

async function openGlobeIfNeeded(page: Page) {
  const cta = page.getByTestId("place-pin-cta");
  if (await cta.isVisible().catch(() => false)) {
    await cta.click();
  }
  await page.locator('[data-testid="play-globe-frame"] canvas, [data-testid="play-globe-stage"] canvas').first().waitFor({
    state: "visible",
  });
}

function routeCase(viewport: (typeof VIEWPORTS)[number], route: AppRoute) {
  return { viewport, route };
}

// Playwright shards this file in contiguous groups. Keep the slow atlas,
// cousins, binder, and Why Here cases in different thirds so three CI shards
// finish together.
const INITIAL_CASES = [
  routeCase(VIEWPORTS[0], "/atlas"),
  routeCase(VIEWPORTS[0], "/"),
  routeCase(VIEWPORTS[0], "/play"),
  routeCase(VIEWPORTS[0], "/play/daily"),
  routeCase(VIEWPORTS[0], "/birds"),
  routeCase(VIEWPORTS[0], "/scan"),
  routeCase(VIEWPORTS[0], "/why"),
  routeCase(VIEWPORTS[0], "/groups"),
  routeCase(VIEWPORTS[0], "/rankings"),
  routeCase(VIEWPORTS[0], "/connections"),
  routeCase(VIEWPORTS[1], "/atlas"),
  routeCase(VIEWPORTS[1], "/"),
  routeCase(VIEWPORTS[1], "/play"),
  routeCase(VIEWPORTS[1], "/play/daily"),
  routeCase(VIEWPORTS[1], "/birds"),
  routeCase(VIEWPORTS[1], "/scan"),
  routeCase(VIEWPORTS[1], "/why"),
  routeCase(VIEWPORTS[1], "/groups"),
  routeCase(VIEWPORTS[1], "/rankings"),
  routeCase(VIEWPORTS[1], "/connections"),
  routeCase(VIEWPORTS[1], "/cousins"),
  routeCase(VIEWPORTS[0], "/cousins"),
  routeCase(VIEWPORTS[0], "/profile"),
  routeCase(VIEWPORTS[1], "/profile"),
] as const;

test.describe("WCAG 2.1 AA axe-core", () => {
  test.beforeEach(async ({ page }) => {
    await seed(page);
  });

  test("atlas binder and life list stay accessible", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas?view=binder", { waitUntil: "load" });
    await expect(page.getByTestId("atlas-binder-view")).toBeVisible();
    await expect(page.getByTestId("atlas-view-species")).toHaveAttribute("aria-selected", "true");
    await expectNoBlockingViolations(page, "atlas species");
    await page.getByTestId("binder-card-snow-leopard").click();
    await expect(page.getByTestId("specimen-flip-card")).toBeVisible();
    await expectNoBlockingViolations(page, "atlas specimen card");
    await page.getByTestId("specimen-flip-toggle").click();
    await expect(page.getByTestId("specimen-card-back")).toBeVisible();
    await expectNoBlockingViolations(page, "atlas specimen card back");
    await page.getByTestId("specimen-card-close").click();
    await page.goto("/atlas?view=life-list", { waitUntil: "load" });
    await expect(page.getByTestId("atlas-binder-view")).toBeVisible();
    await expect(page.getByTestId("binder-filter-seen-in-real-life")).toHaveAttribute("aria-pressed", "true");
    await expectNoBlockingViolations(page, "atlas species seen irl");
    await page.getByTestId("atlas-view-map").click();
    await expect(page.getByTestId("atlas-view-map")).toHaveAttribute("aria-selected", "true");
    await expectNoBlockingViolations(page, "atlas map");
  });

  for (const item of INITIAL_CASES.slice(0, 9)) {
    test(`${item.viewport.name} ${item.route} initial state has no serious, critical, or moderate violations`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: item.viewport.width, height: item.viewport.height });
      await page.goto(item.route, { waitUntil: "load" });
      await waitForRoute(page, item.route);
      await expect(page.getByRole("link", { name: "Skip to main content" })).toHaveAttribute("href", "#main-content");
      await expect(page.locator("main#main-content")).toHaveCount(1);
      await expectNoBlockingViolations(page, `${item.viewport.name} ${item.route}`);
    });
  }

  test("profile archive calendar stays accessible", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/profile", { waitUntil: "load" });
    await expect(page.getByTestId("archive-calendar")).toBeVisible();
    await expectNoBlockingViolations(page, "profile calendar");
    const day = page.getByRole("button", { name: /unplayed past day|today, not played yet/i }).first();
    if (await day.isVisible().catch(() => false)) {
      await day.click();
      await expect(page.getByTestId("archive-day-sheet")).toBeVisible();
      await expectNoBlockingViolations(page, "profile archive day");
    }
  });

  test("play post-guess Why Here stays accessible", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/play/daily", { waitUntil: "load" });
    await waitForRoute(page, "/play/daily");
    await openGlobeIfNeeded(page);
    const canvas = page.locator('[data-testid="play-globe-frame"] canvas, [data-testid="play-globe-stage"] canvas').first();
    const box = await canvas.boundingBox();
    expect(box).toBeTruthy();
    await page.mouse.click(box!.x + box!.width * 0.52, box!.y + box!.height * 0.42);
    await expect(page.getByTestId("why-here-beat")).toBeVisible({ timeout: 20_000 });
    await expectNoBlockingViolations(page, "play why here");
  });

  for (const item of INITIAL_CASES.slice(9, 19)) {
    test(`${item.viewport.name} ${item.route} initial state has no serious, critical, or moderate violations`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: item.viewport.width, height: item.viewport.height });
      await page.goto(item.route, { waitUntil: "load" });
      await waitForRoute(page, item.route);
      await expect(page.getByRole("link", { name: "Skip to main content" })).toHaveAttribute("href", "#main-content");
      await expect(page.locator("main#main-content")).toHaveCount(1);
      await expectNoBlockingViolations(page, `${item.viewport.name} ${item.route}`);
    });
  }

  test("atlas field guide sheet stays accessible", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/atlas", { waitUntil: "load" });
    await page.getByRole("button", { name: /Learn more about|Open realm/i }).first().click();
    await expect(page.getByTestId("atlas-guide-scroll")).toBeVisible();
    await expect(page.locator(".atlas-guide-sheet.is-shown")).toBeVisible();
    await expectNoBlockingViolations(page, "atlas field guide");
  });

  for (const item of INITIAL_CASES.slice(19)) {
    test(`${item.viewport.name} ${item.route} initial state has no serious, critical, or moderate violations`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: item.viewport.width, height: item.viewport.height });
      await page.goto(item.route, { waitUntil: "load" });
      await waitForRoute(page, item.route);
      await expect(page.getByRole("link", { name: "Skip to main content" })).toHaveAttribute("href", "#main-content");
      await expect(page.locator("main#main-content")).toHaveCount(1);
      await expectNoBlockingViolations(page, `${item.viewport.name} ${item.route}`);
    });
  }

  test("mobile menu drawer stays accessible", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "load" });
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectNoBlockingViolations(page, "mobile menu");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  });

  test("home Field Guide dialog stays accessible", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "load" });
    await page.getByRole("button", { name: "Field Guide" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByTestId("field-guide-scroll")).toBeVisible();
    await expectNoBlockingViolations(page, "home field guide");
  });

  test("skip link moves focus to main content", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "load" });
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    await skip.press("Enter");
    await expect(page.locator("main#main-content")).toBeFocused();
  });

  test("Home, Play, Profile, and the manifest never render the BioTap working name", async ({ page, request }) => {
    for (const route of ["/", "/play", "/profile"] as const) {
      const response = await page.goto(route, { waitUntil: "load" });
      const initialHtml = await response!.text();
      expect(initialHtml, `${route} response HTML`).not.toContain("BioTap");
      const renderedHtml = await page.content();
      expect(renderedHtml, `${route} rendered HTML`).not.toContain("BioTap");
      await expect(page.getByRole("link", { name: "Wallacea home" }).first()).toBeVisible();
    }

    const manifestResponse = await request.get("/manifest.webmanifest");
    expect(manifestResponse.ok()).toBe(true);
    const manifestText = await manifestResponse.text();
    expect(manifestText).not.toContain("BioTap");
    expect(manifestText).toContain("Wallacea");
  });
});
