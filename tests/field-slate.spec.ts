import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./biotap-test";
import { todayIso } from "../src/domain/daily";

const VIEWPORTS = [
  { name: "360", width: 360, height: 780 },
  { name: "390", width: 390, height: 844 },
  { name: "430", width: 430, height: 932 },
  { name: "1280", width: 1280, height: 800 },
] as const;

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

async function tapVisibleControl(page: Page, locator: ReturnType<Page["getByText"]>) {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  expect(box).toBeTruthy();
  await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
}

async function assertPointerCursors(page: Page) {
  const issues = await page.evaluate(() => {
    const problems: string[] = [];
    const visible = (el: Element) => {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };
    for (const el of document.querySelectorAll("button, a[href]")) {
      if (!visible(el)) continue;
      if (el.matches("button:disabled")) continue;
      if (window.getComputedStyle(el).cursor !== "pointer") {
        problems.push((el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 48));
      }
    }
    return problems;
  });
  expect(issues).toEqual([]);
}

test.describe("Today's Field Slate hub", () => {
  test.beforeEach(async ({ page }) => {
    await seedFresh(page);
  });

  for (const viewport of VIEWPORTS) {
    test(`renders all 4 daily games with no overflow at ${viewport.name}px`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/play");
      await expect(page.getByRole("heading", { name: "Today's Field Slate" })).toBeVisible();
      await expect(page.getByTestId("field-slate-card-daily")).toBeVisible();
      await expect(page.getByTestId("field-slate-card-connections")).toBeVisible();
      await expect(page.getByTestId("field-slate-card-cousins")).toBeVisible();
      await expect(page.getByTestId("field-slate-card-transect")).toBeVisible();
      await expect(page.getByTestId("field-slate-continue")).toBeVisible();
      await expect(page.getByRole("link", { name: "Birds Mode" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Daily Archive" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Field Atlas" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Bio-Scanner" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Field Groups" })).toBeVisible();
      await assertNoHorizontalOverflow(page);
      await assertPointerCursors(page);
    });
  }

  test("shows live completion state from local stores", async ({ page }) => {
    const today = todayIso();
    await page.addInitScript((dateKey) => {
      window.localStorage.setItem(
        "biotap:v1:runs",
        JSON.stringify([
          {
            id: "daily-run",
            date: dateKey,
            mode: "daily",
            puzzleNumber: 1,
            guesses: [{ speciesId: "snow-leopard" }],
            totalScore: 570,
            maxScore: 1000,
            perfects: 0,
            completedAt: new Date().toISOString(),
          },
        ]),
      );
      window.localStorage.setItem(
        "biotap:v1:connections",
        JSON.stringify({
          runs: {
            [dateKey]: {
              date: dateKey,
              puzzleId: "first-light",
              selected: [],
              remaining: [],
              shuffleNonce: 0,
              solvedGroupIds: ["a", "b"],
              mistakes: 0,
              guesses: [],
              status: "playing",
            },
          },
          streak: { current: 0, best: 0, lastWonDate: null },
        }),
      );
    }, today);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/play");
    await expect(page.getByTestId("field-slate-card-daily")).toHaveAttribute("data-status", "done");
    await expect(page.getByTestId("field-slate-result-daily")).toHaveText("570 / 1,000");
    await expect(page.getByTestId("field-slate-card-connections")).toHaveAttribute("data-status", "playing");
    await expect(page.getByTestId("field-slate-progress-connections")).toHaveText("2/3 groups found");
    await expect(page.getByTestId("field-slate-progress-copy")).toHaveText("1 / 4 expeditions completed today");
    await expect(page.getByTestId("field-slate-continue")).toHaveAttribute("href", "/connections");
  });

  test("keeps archive and specimen deep links on the Daily 5 globe", async ({ page }) => {
    for (const path of ["/play?date=2026-12-20", "/play?specimen=snow-leopard", "/play?mode=birds", "/play?pack=desert-rain-shadow"]) {
      await page.goto(path);
      await expect(page.getByTestId("mobile-species-dossier")).toBeVisible({ timeout: 20_000 });
      await expect(page.getByRole("heading", { name: "Today's Field Slate" })).toHaveCount(0);
    }
  });

  test("Play nav opens the hub and Daily 5 card opens the globe", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByTestId("header-play").click();
    await expect(page).toHaveURL(/\/play\/?$/);
    await expect(page.getByRole("heading", { name: "Today's Field Slate" })).toBeVisible();
    await tapVisibleControl(page, page.getByTestId("field-slate-card-daily").getByText("Play Daily 5", { exact: true }));
    await expect(page).toHaveURL(/\/play\/daily/);
    await expect(page.getByTestId("mobile-species-dossier")).toBeVisible({ timeout: 20_000 });
  });

  test("completed Daily 5 View Results pill opens the globe scorecard", async ({ page }) => {
    const today = todayIso();
    await page.addInitScript((dateKey) => {
      window.localStorage.setItem(
        "biotap:v1:runs",
        JSON.stringify([
          {
            id: "daily-run",
            date: dateKey,
            mode: "daily",
            puzzleNumber: 1,
            guesses: [
              "snow-leopard",
              "california-condor",
              "hoatzin",
              "keel-billed-toucan",
              "andean-cock-of-the-rock",
            ].map((speciesId) => ({
              speciesId,
              tap: { lng: 0, lat: 0 },
              usedPhotoHint: false,
              distanceKm: 100,
              insideRange: false,
              tappedRealm: null,
              baseScore: 80,
              multiplier: 1,
              points: 80,
              percent: 80,
            })),
            totalScore: 570,
            maxScore: 1000,
            perfects: 0,
            completedAt: new Date().toISOString(),
          },
        ]),
      );
    }, today);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/play");
    await tapVisibleControl(page, page.getByTestId("field-slate-card-daily").getByText("Replay", { exact: true }));
    await expect(page).toHaveURL(/\/play\/daily\?replay=1/);
    await page.goto("/play");
    await tapVisibleControl(page, page.getByTestId("field-slate-card-daily").getByText("Review Daily 5", { exact: true }));
    await expect(page).toHaveURL(/\/play\/daily/);
    await expect(page.getByText("DAILY SCORE CARD")).toBeVisible({ timeout: 20_000 });
  });

  test("hub passes WCAG 2.1 AA axe-core", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/play", { waitUntil: "load" });
    await expect(page.getByRole("heading", { name: "Today's Field Slate" })).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const blocking = results.violations.filter((violation) =>
      ["serious", "critical", "moderate"].includes(violation.impact ?? ""),
    );
    expect(blocking, blocking.map((item) => `${item.id} (${item.nodes.length})`).join(", ")).toEqual([]);
  });
});
