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

async function assertUniqueRowCtas(page: Page, expected: Record<string, string>) {
  const rows = page.locator(".ds-row[data-cta-route]");
  await expect(rows).toHaveCount(Object.keys(expected).length);
  const seen = new Map<string, string>();
  for (const [route, label] of Object.entries(expected)) {
    const row = page.locator(`.ds-row[data-cta-route="${route}"]`);
    await expect(row).toHaveAttribute("href", route);
    await expect(row.locator(".ds-row-cta")).toHaveText(label);
    expect(seen.has(label), `duplicate CTA "${label}" on ${route} and ${seen.get(label)}`).toBeFalsy();
    seen.set(label, route);
  }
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

  test("guest home header renders immediately without waiting for hydration", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    const response = await page.goto("/", { waitUntil: "domcontentloaded" });
    const html = await response!.text();
    expect(html).toContain('data-testid="header-menu"');
    expect(html).toContain('data-testid="header-play"');
    expect(html).toContain("ds-brand");
    expect(html).not.toContain('<header class="ds-header" style="height:var(--header-h)"></header>');
    await expect(page.getByTestId("header-menu")).toBeVisible();
    await expect(page.getByRole("link", { name: /Wallacea/ }).first()).toBeVisible();
    await expect(page.getByTestId("header-play")).toBeVisible();
  });

  test("Home and Play row CTAs are unique and match their destinations", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });

    const homeCtas: Record<string, string> = {
      "/connections": "Play today’s grid →",
      "/cousins": "Play face-off →",
      "/transect": "Play Transect →",
      "/birds": "Play birds →",
      "/play/daily?mode=endless": "Start Run →",
      "/profile": "Open profile →",
      "/why": "Read why →",
    };
    const playCtas: Record<string, string> = {
      "/play/daily": "Play Daily 5",
      "/connections": "Play grid",
      "/cousins": "Play face-off",
      "/transect": "Play Transect",
      "/birds": "Open Birds Mode →",
      "/archive": "Open archive →",
      "/atlas": "Open atlas →",
      "/why": "Why life lives here →",
      "/scan": "Open scanner →",
      "/groups": "Open groups →",
    };

    await page.goto("/");
    await expect(page.getByRole("link", { name: /Play Today's 5/ })).toBeVisible();
    await assertUniqueRowCtas(page, homeCtas);
    await expect(page.locator('.ds-row[data-cta-route="/cousins"] .ds-row-cta')).toHaveText("Play face-off →");
    await expect(page.locator('.ds-row[data-cta-route="/cousins"]')).not.toContainText("Play today's 5");

    await page.goto("/play");
    await expect(page.getByTestId("field-slate-grid")).toBeVisible();
    await assertUniqueRowCtas(page, playCtas);
  });

  test("guest home collapses empty stats into one compact line", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByTestId("home-guest-progress")).toBeVisible();
    await expect(page.locator(".ds-stat-label", { hasText: "BEST" })).toHaveCount(0);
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
    const label = page.locator(".ds-stat-label", { hasText: "BEST" });
    await expect(label).toBeVisible();
    const clipped = await label.evaluate((node) => node.scrollWidth > node.clientWidth + 1);
    expect(clipped).toBeFalsy();
    await assertNoHorizontalOverflow(page);
  });

  for (const width of [320, 390, 430] as const) {
    test(`home stat tile labels stay single-line with equal heights at ${width}px`, async ({ page }) => {
      await seedFresh(page);
      await page.addInitScript(() => {
        const today = new Date();
        const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
        window.localStorage.setItem(
          "biotap:v1:stats",
          JSON.stringify({
            streak: { current: 18, best: 18, lastCompletedDate: date },
            totalRuns: 24,
            totalPerfects: 11,
            bestDailyScore: 869,
            birdsRuns: 0,
          }),
        );
        window.localStorage.setItem(
          "biotap:v1:runs",
          JSON.stringify([
            {
              id: "stat-tile-run",
              date,
              mode: "daily",
              puzzleNumber: 366,
              guesses: [91, 84, 77, 100, 62].map((percent, index) => ({
                speciesId: `seed-${index}`,
                tap: { lng: 0, lat: 0 },
                usedPhotoHint: false,
                distanceKm: 40,
                insideRange: true,
                tappedRealm: "Nearctic",
                baseScore: percent,
                multiplier: 1,
                points: percent,
                percent,
              })),
              totalScore: 812,
              maxScore: 1000,
              perfects: 2,
              completedAt: `${date}T12:00:00.000Z`,
            },
          ]),
        );
      });
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/");
      const tiles = page.locator(".home-stats .ds-stat");
      await expect(tiles).toHaveCount(4);
      const metrics = await tiles.evaluateAll((nodes) =>
        nodes.map((node) => {
          const label = node.querySelector(".ds-stat-label") as HTMLElement;
          const style = getComputedStyle(label);
          return {
            height: Math.round(node.getBoundingClientRect().height),
            label: label.textContent,
            nowrap: style.whiteSpace === "nowrap",
            wraps: label.getBoundingClientRect().height > 20,
            clipped: label.scrollWidth > label.clientWidth + 1,
          };
        }),
      );
      expect(metrics.map((row) => row.label)).toEqual(["STREAK", "SCORE", "BEST", "PERFECTS"]);
      expect(metrics.every((row) => row.nowrap && !row.wraps && !row.clipped)).toBeTruthy();
      expect(new Set(metrics.map((row) => row.height)).size).toBe(1);

      const speciesRows = page.locator("[data-testid='home-species-performance'] .home-species-perf-row");
      await expect(speciesRows).toHaveCount(5);
      const rowMetrics = await speciesRows.evaluateAll((nodes) =>
        nodes.map((node) => {
          const name = node.querySelector("strong") as HTMLElement;
          const score = node.querySelector(".tnum") as HTMLElement;
          const nameBox = name.getBoundingClientRect();
          const scoreBox = score.getBoundingClientRect();
          const rowBox = node.getBoundingClientRect();
          return {
            sameLine: Math.abs(nameBox.top - scoreBox.top) < 4,
            scoreRight: scoreBox.right >= rowBox.right - 2 && scoreBox.left > nameBox.right,
            tabular: getComputedStyle(score).fontVariantNumeric.includes("tabular-nums"),
            score: score.textContent,
          };
        }),
      );
      expect(rowMetrics.map((row) => row.score)).toEqual(["91", "84", "77", "100", "62"]);
      expect(rowMetrics.every((row) => row.sameLine && row.scoreRight && row.tabular)).toBeTruthy();
      await assertNoHorizontalOverflow(page);
    });
  }

  test("mobile menu sits on the top-left and opens the field journal", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const menu = page.getByTestId("header-menu");
    const brand = page.getByRole("link", { name: /Wallacea/ }).first();
    const menuBox = await menu.boundingBox();
    const brandBox = await brand.boundingBox();
    expect(menuBox).toBeTruthy();
    expect(brandBox).toBeTruthy();
    expect(menuBox!.x).toBeLessThan(brandBox!.x);
    expect(menuBox!.width).toBeGreaterThanOrEqual(44);
    expect(menuBox!.height).toBeGreaterThanOrEqual(44);
    await menu.click();
    await expect(page.getByRole("dialog", { name: "Wallacea" })).toBeVisible();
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
