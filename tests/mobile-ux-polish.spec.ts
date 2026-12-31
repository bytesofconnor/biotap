import { expect, test, type Page } from "./biotap-test";

async function seedPlay(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:e2e:specimens3d", "1");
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
        specimens3d: true,
      }),
    );
    window.localStorage.setItem("biotap.earthForces", "1");
  });
}

async function openGlobeAndReveal(page: Page) {
  await page.getByTestId("place-pin-cta").click();
  const canvas = page.locator('[data-testid="play-globe-frame"] canvas').first();
  await canvas.waitFor();
  const box = await canvas.boundingBox();
  expect(box).toBeTruthy();
  await page.mouse.click(box!.x + box!.width * 0.55, box!.y + box!.height * 0.42);
  await page.getByTestId("why-here-skip").click();
  await page.getByTestId("field-note-sheet").waitFor({ timeout: 20_000 });
}

test.describe("mobile UX polish", () => {
  for (const width of [360, 390, 430] as const) {
    test(`peek Field note toggle fits inside sheet at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await seedPlay(page);
      await page.goto("/play?specimen=whale-shark");
      await openGlobeAndReveal(page);
      const sheet = page.getByTestId("field-note-sheet");
      await expect(sheet).toHaveAttribute("data-sheet-detent", "peek");
      await expect(page.getByTestId("field-note-toggle")).toBeVisible();
      const fit = await page.evaluate(() => {
        const sheetEl = document.querySelector("[data-testid='field-note-sheet']");
        const btn = document.querySelector("[data-testid='field-note-toggle']");
        if (!sheetEl || !btn) return { ok: false };
        const sr = sheetEl.getBoundingClientRect();
        const br = btn.getBoundingClientRect();
        return { ok: br.bottom <= sr.bottom - 4 && br.top >= sr.top + 2, gap: sr.bottom - br.bottom };
      });
      expect(fit.ok, `Field note toggle clipped at ${width}px (gap=${fit.gap})`).toBeTruthy();
    });
  }

  test.use({ viewport: { width: 390, height: 844 } });

  test("reveal sheet detents, whale shark copy, attribution clearance, and no hud scrim", async ({
    page,
  }) => {
    await seedPlay(page);
    await page.goto("/play?specimen=whale-shark");
    await openGlobeAndReveal(page);

    const sheet = page.getByTestId("field-note-sheet");
    await expect(sheet).toHaveAttribute("data-sheet-detent", "peek");
    const peek = await sheet.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const attrib = document.querySelector(".globe-attrib-play");
      const ar = attrib?.getBoundingClientRect();
      return {
        height: Math.round(rect.height),
        attribClears: Boolean(ar && ar.bottom <= rect.top - 2),
      };
    });
    expect(peek.height).toBeGreaterThanOrEqual(220);
    expect(peek.height).toBeLessThanOrEqual(Math.round(844 * 0.58));
    expect(peek.attribClears).toBeTruthy();
    await expect(page.getByTestId("reveal-outcome")).toBeVisible();
    await expect(page.getByTestId("reveal-hook")).toContainText(/tropical and warm temperate seas/i);

    await page.getByTestId("field-note-toggle").click();
    await expect(sheet).toHaveAttribute("data-sheet-detent", "expanded");
    const expanded = await sheet.evaluate((el) => Math.round(el.getBoundingClientRect().height));
    expect(expanded).toBeGreaterThanOrEqual(Math.round(844 * 0.78));
    const scrollH = await page.getByTestId("field-note-sheet-scroll").evaluate((el) => el.clientHeight);
    expect(scrollH).toBeGreaterThan(180);
    await expect(page.getByRole("button", { name: "This species" })).toBeVisible();
    const callout = await page.getByTestId("earth-force-callout").innerText();
    expect(callout).not.toMatch(/Kuroshio/i);
    expect(callout).toMatch(/tropical and warm temperate seas/i);

    await page.getByTestId("field-note-toggle").click();
    await expect(sheet).toHaveAttribute("data-sheet-detent", "peek");

    const scrim = await page.evaluate(() => {
      const el = document.querySelector(".hud-scrim");
      return el ? getComputedStyle(el).display : "missing";
    });
    expect(scrim).toBe("none");
  });

  test("dossier title hierarchy and slim 3D/Photo toggle", async ({ page }) => {
    await seedPlay(page);
    await page.goto("/play?specimen=walrus");
    await expect(page.getByTestId("mobile-species-dossier")).toBeVisible();

    const title = await page.locator("h1.play-species-name").evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        fontSize: parseFloat(style.fontSize),
        fontWeight: style.fontWeight,
        marginBottom: parseFloat(style.marginBottom),
      };
    });
    expect(title.fontSize).toBeGreaterThanOrEqual(24);
    expect(Number(title.fontWeight)).toBeGreaterThanOrEqual(600);
    expect(title.marginBottom).toBeGreaterThanOrEqual(10);

    const toggle = await page.getByTestId("specimen-view-toggle").evaluate((el) => {
      const style = getComputedStyle(el);
      return { width: parseFloat(style.width), cursor: style.cursor };
    });
    expect(toggle.width).toBeLessThanOrEqual(136);
    await expect(page.getByTestId("specimen-view-toggle").getByRole("button", { name: "3D" })).toHaveCSS(
      "cursor",
      "pointer",
    );
  });
});
