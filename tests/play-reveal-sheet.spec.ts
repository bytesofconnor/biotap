import { expect, test, type Page } from "./biotap-test";
import fs from "node:fs";
import path from "node:path";

const ARTIFACT_DIR = "/opt/cursor/artifacts/biotap-after";

async function seedPlay(page: Page) {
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
    window.localStorage.setItem("biotap.earthForces", "1");
    window.localStorage.removeItem("biotap:v1:playSession");
  });
}

async function openGlobe(page: Page) {
  const canvas = page.locator('[data-testid="play-globe-frame"] canvas, [data-testid="play-globe-stage"] canvas').first();
  const cta = page.getByTestId("place-pin-cta");
  await expect
    .poll(async () => (await canvas.isVisible().catch(() => false)) || (await cta.isVisible().catch(() => false)))
    .toBe(true);
  if (await cta.isVisible().catch(() => false)) {
    await cta.click();
  }
  await canvas.waitFor({ state: "visible" });
  await page.waitForFunction(() => {
    const host = document.querySelector(".maplibregl-map") as (HTMLElement & { biotapMap?: unknown }) | null;
    return Boolean(host?.biotapMap);
  });
}

async function jumpAndClick(page: Page, lng: number, lat: number) {
  await page.evaluate(
    ([nextLng, nextLat]) => {
      const host = document.querySelector(".maplibregl-map") as HTMLElement & {
        biotapMap?: { jumpTo: (opts: { center: [number, number]; zoom: number }) => void; getZoom: () => number };
      };
      const map = host?.biotapMap;
      if (!map) throw new Error("MapLibre map is not ready");
      map.jumpTo({ center: [nextLng, nextLat], zoom: Math.max(map.getZoom(), 2.4) });
    },
    [lng, lat] as const,
  );
  await page.waitForFunction(
    ([nextLng, nextLat]) => {
      const host = document.querySelector(".maplibregl-map") as HTMLElement & {
        biotapMap?: { getCenter: () => { lng: number; lat: number } };
      };
      const center = host?.biotapMap?.getCenter();
      if (!center) return false;
      const dLng = Math.abs(((((center.lng - nextLng) % 360) + 540) % 360) - 180);
      return dLng < 2 && Math.abs(center.lat - nextLat) < 2;
    },
    [lng, lat] as const,
  );
  const point = await page.evaluate(
    ([nextLng, nextLat]) => {
      const host = document.querySelector(".maplibregl-map") as HTMLElement & {
        biotapMap?: {
          project: (lngLat: [number, number]) => { x: number; y: number };
          getCanvas: () => HTMLCanvasElement;
        };
      };
      const map = host?.biotapMap;
      if (!map) throw new Error("MapLibre map is not ready");
      const projected = map.project([nextLng, nextLat]);
      const rect = map.getCanvas().getBoundingClientRect();
      return { x: rect.left + projected.x, y: rect.top + projected.y };
    },
    [lng, lat] as const,
  );
  await page.mouse.click(point.x, point.y);
  await skipWhyHereBeat(page);
  await page.getByRole("button", { name: /Next Round|See Score/i }).waitFor({ timeout: 20_000 });
}

async function revealGuess(page: Page) {
  const canvas = page.locator('[data-testid="play-globe-frame"] canvas, [data-testid="play-globe-stage"] canvas').first();
  const box = await canvas.boundingBox();
  expect(box).toBeTruthy();
  await page.mouse.click(box!.x + box!.width * 0.52, box!.y + box!.height * 0.42);
  await skipWhyHereBeat(page);
  await page.getByRole("button", { name: /Next Round|See Score/i }).waitFor({ timeout: 20_000 });
}

async function skipWhyHereBeat(page: Page) {
  const skip = page.getByTestId("why-here-skip");
  await skip.waitFor({ timeout: 20_000 });
  await skip.click();
}

async function assertNoTextClip(page: Page, testId: string) {
  const metrics = await page.getByTestId(testId).evaluate((el) => ({
    scrollWidth: (el as HTMLElement).scrollWidth,
    clientWidth: (el as HTMLElement).clientWidth,
  }));
  expect(metrics.scrollWidth, testId).toBeLessThanOrEqual(metrics.clientWidth + 1);
}

async function readCamera(page: Page) {
  return page.evaluate(() => {
    const host = document.querySelector(".maplibregl-map") as HTMLElement & {
      biotapMap?: { getCenter: () => { lng: number; lat: number }; getZoom: () => number; getPadding: () => { top: number; bottom: number } };
    };
    const map = host?.biotapMap;
    if (!map) throw new Error("MapLibre map is not ready");
    const center = map.getCenter();
    return { lng: center.lng, lat: center.lat, zoom: map.getZoom(), padding: map.getPadding() };
  });
}

test.describe("play reveal and field note sheet", () => {
  test.beforeAll(() => {
    fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  });

  for (const viewport of [
    { width: 360, height: 740 },
    { width: 390, height: 844 },
    { width: 402, height: 874 },
    { width: 768, height: 1024 },
    { width: 1280, height: 800 },
  ] as const) {
    test(`reveal sheet stays readable at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await seedPlay(page);
      await page.goto("/play?specimen=whale-shark");
      await openGlobe(page);
      await expect(page.getByTestId("lat-guide-label-equator")).toBeVisible({ timeout: 20_000 });
      await revealGuess(page);

      await expect(page.getByTestId("reveal-outcome")).toBeVisible();
      await assertNoTextClip(page, "reveal-outcome");
      await assertNoTextClip(page, "reveal-hook");
      await expect(page.getByTestId("reveal-distance")).toContainText(/range is |inside native range|from nearest native range/);

      if (viewport.width < 768) {
        const sheet = page.getByTestId("field-note-sheet");
        await expect(sheet).toHaveAttribute("data-sheet-detent", "peek");
        const points = page.getByTestId("reveal-points");
        const pointsText = (await points.innerText()).trim();
        if (/\+0 pts/.test(pointsText)) {
          await expect(points).not.toHaveClass(/accent-emerald/);
        }
        await page.getByTestId("field-note-toggle").click();
        await expect(sheet).toHaveAttribute("data-sheet-detent", "expanded");
        const metrics = await sheet.evaluate((el) => {
          const scroll = el.querySelector("[data-testid='field-note-sheet-scroll']");
          return {
            height: Math.round(el.getBoundingClientRect().height),
            scroll: scroll ? (scroll as HTMLElement).clientHeight : 0,
            maxHeight: getComputedStyle(el).maxHeight,
          };
        });
        expect(metrics.height).toBeGreaterThanOrEqual(Math.round(viewport.height * 0.74));
        expect(metrics.scroll).toBeGreaterThan(160);
        await expect(page.getByTestId("earth-force-species-why")).toContainText(/tropical and warm temperate seas/i);
        await expect(page.getByTestId("earth-force-callout")).not.toContainText(/Kuroshio/i);
        const noteText = await page.getByTestId("field-note-sheet-scroll").innerText();
        expect(noteText.match(/Equatorial Belt/g)?.length ?? 0).toBe(1);
        const padding = await readCamera(page);
        const canvasHeight = await page.locator('[data-testid="play-globe-frame"] canvas').first().evaluate((el) => (el as HTMLCanvasElement).clientHeight);
        expect(padding.padding.top + padding.padding.bottom).toBeLessThan(canvasHeight - 80);
        expect(padding.padding.bottom).toBeLessThan(Math.round(viewport.height * 0.5));
      } else {
        await expect(page.getByTestId("earth-force-callout")).toBeVisible();
        const padding = await readCamera(page);
        expect(padding.padding.bottom).toBeGreaterThan(120);
      }

      await page.screenshot({
        path: path.join(ARTIFACT_DIR, `reveal-${viewport.width}x${viewport.height}.png`),
        animations: "disabled",
      });
    });
  }

  test("reveal sheet at 390 keeps the hook readable and shares the sheet inset", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    await page.goto("/play?specimen=whale-shark");
    await openGlobe(page);
    await revealGuess(page);

    const sheet = page.getByTestId("field-note-sheet");
    await expect(sheet).toHaveAttribute("data-sheet-detent", "peek");
    const metrics = await page.evaluate(() => {
      const sheetEl = document.querySelector("[data-testid='field-note-sheet']") as HTMLElement | null;
      const panel = document.querySelector("[data-testid='reveal-outcome']") as HTMLElement | null;
      const hook = document.querySelector("[data-testid='reveal-hook']") as HTMLElement | null;
      const scroll = document.querySelector("[data-testid='field-note-peek-scroll']") as HTMLElement | null;
      const next = [...document.querySelectorAll("button")].find((el) =>
        /Next Round|See Score/.test(el.textContent || ""),
      ) as HTMLElement | undefined;
      if (!sheetEl || !panel || !hook || !scroll || !next) return null;
      const sheetBox = sheetEl.getBoundingClientRect();
      const panelBox = panel.getBoundingClientRect();
      const nextBox = next.getBoundingClientRect();
      const hookFits = hook.scrollHeight <= hook.clientHeight + 1;
      const scrollable = scroll.scrollHeight > scroll.clientHeight + 1;
      return {
        hookFits,
        scrollable,
        hookScrollHeight: hook.scrollHeight,
        hookClientHeight: hook.clientHeight,
        panelLeft: panelBox.left,
        panelRight: panelBox.right,
        nextLeft: nextBox.left,
        nextRight: nextBox.right,
        sheetLeft: sheetBox.left,
        sheetRight: sheetBox.right,
        sheetPadLeft: parseFloat(getComputedStyle(sheetEl).paddingLeft),
        sheetPadRight: parseFloat(getComputedStyle(sheetEl).paddingRight),
        gapAboveNext: nextBox.top - panelBox.bottom,
      };
    });
    expect(metrics).toBeTruthy();
    expect(metrics!.hookFits || metrics!.scrollable).toBeTruthy();
    expect(Math.abs(metrics!.panelLeft - metrics!.nextLeft)).toBeLessThanOrEqual(2);
    expect(Math.abs(metrics!.panelRight - metrics!.nextRight)).toBeLessThanOrEqual(2);
    expect(metrics!.panelLeft).toBeGreaterThanOrEqual(metrics!.sheetLeft + metrics!.sheetPadLeft - 1);
    expect(metrics!.panelRight).toBeLessThanOrEqual(metrics!.sheetRight - metrics!.sheetPadRight + 1);
    expect(metrics!.gapAboveNext).toBeGreaterThanOrEqual(8);
  });

  test("peek hit and miss reveals stay readable at 390x844", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    await page.goto("/play?specimen=whale-shark");
    await openGlobe(page);
    await jumpAndClick(page, -84.296, 1.596);
    await expect(page.getByTestId("field-note-sheet")).toHaveAttribute("data-sheet-detent", "peek");
    await expect(page.getByTestId("reveal-outcome")).toBeVisible();
    await expect(page.getByTestId("reveal-points")).toContainText("+100 pts");
    const hitPercent = Number((await page.getByTestId("reveal-outcome").innerText()).match(/(\d+)\s*%/)?.[1] ?? "0");
    expect(hitPercent).toBeGreaterThanOrEqual(90);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "peek-hit-390x844.png"),
      animations: "disabled",
    });

    await page.goto("/play?specimen=whale-shark&pin=miss");
    await openGlobe(page);
    await jumpAndClick(page, 0, -70);
    await expect(page.getByTestId("field-note-sheet")).toHaveAttribute("data-sheet-detent", "peek");
    const points = page.getByTestId("reveal-points");
    await expect(points).toContainText("+0 pts");
    await expect(points).toHaveCSS("color", "rgb(196, 176, 154)");
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "peek-miss-390x844.png"),
      animations: "disabled",
    });
  });

  test("settings sheet exposes the Latitude guides toggle", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    await page.goto("/play?specimen=whale-shark");
    await openGlobe(page);
    await page.getByTestId("play-settings-button").click();
    await expect(page.getByText("Latitude guides")).toBeVisible();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "settings-lat-390x844.png"),
      animations: "disabled",
    });
  });

  test("This species reframes the camera and Hide forces clears the overlay", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    await page.goto("/play?specimen=marine-iguana");
    await openGlobe(page);
    await jumpAndClick(page, 20, -72);
    await page.getByTestId("field-note-toggle").click();
    await expect(page.getByRole("button", { name: "This species" })).toBeVisible();
    await page.getByRole("button", { name: "This species" }).click();
    await expect(page.getByTestId("earth-force-callout")).toContainText(/Humboldt Cold Current/);
    const framedOnGalapagosHumboldt = async () => {
      const camera = await readCamera(page);
      const lng = ((((camera.lng + 180) % 360) + 360) % 360) - 180;
      return camera.zoom > 1.45 && camera.lat > -35 && camera.lat < 8 && lng > -100 && lng < -70;
    };
    await expect.poll(framedOnGalapagosHumboldt).toBe(true);
    await page.getByTestId("field-note-toggle").click();
    await expect(page.getByTestId("field-note-sheet")).toHaveAttribute("data-sheet-detent", "peek");
    await expect.poll(framedOnGalapagosHumboldt).toBe(true);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "forces-marine-iguana-390x844.png"),
      animations: "disabled",
    });
    await page.getByTestId("field-note-toggle").click();
    await page.getByTestId("hide-forces-chip").click();
    await expect(page.getByTestId("earth-force-callout")).toHaveCount(0);
  });

  for (const viewport of [
    { width: 390, height: 664 },
    { width: 375, height: 667 },
    { width: 390, height: 844 },
  ] as const) {
    test(`peek Next Round stays fully visible at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await seedPlay(page);
      await page.goto("/play?specimen=whale-shark");
      await openGlobe(page);
      await revealGuess(page);
      const sheet = page.getByTestId("field-note-sheet");
      await expect(sheet).toHaveAttribute("data-sheet-detent", "peek");
      const next = page.getByRole("button", { name: /Next Round|See Score/i });
      await expect(next).toBeVisible();
      const metrics = await page.evaluate(() => {
        const sheetEl = document.querySelector("[data-testid='field-note-sheet']");
        const btn = [...document.querySelectorAll("button")].find((el) =>
          /Next Round|See Score/.test(el.textContent || ""),
        );
        const dock = document.querySelector("[data-testid='field-dock']");
        if (!sheetEl || !btn) return null;
        const sr = sheetEl.getBoundingClientRect();
        const br = btn.getBoundingClientRect();
        const dr = dock?.getBoundingClientRect();
        return {
          btnTop: br.top,
          btnBottom: br.bottom,
          btnHeight: br.height,
          sheetTop: sr.top,
          sheetBottom: sr.bottom,
          dockTop: dr?.top ?? window.innerHeight,
          viewportHeight: window.innerHeight,
        };
      });
      expect(metrics).toBeTruthy();
      expect(metrics!.btnHeight).toBeGreaterThanOrEqual(44);
      expect(metrics!.btnTop).toBeGreaterThanOrEqual(metrics!.sheetTop - 0.5);
      expect(metrics!.btnBottom).toBeLessThanOrEqual(metrics!.sheetBottom + 0.5);
      expect(metrics!.btnBottom).toBeLessThanOrEqual(metrics!.viewportHeight + 0.5);
      expect(metrics!.btnBottom).toBeLessThanOrEqual(metrics!.dockTop + 0.5);
    });
  }

  for (const viewport of [
    { width: 390, height: 664 },
    { width: 390, height: 844 },
  ] as const) {
    test(`tapping Forces twice keeps the globe zoom in bounds at ${viewport.width}x${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await seedPlay(page);
      await page.addInitScript(() => {
        window.localStorage.removeItem("biotap.earthForces");
      });
      await page.goto("/play?specimen=marine-iguana");
      await openGlobe(page);
      await revealGuess(page);
      const afterReveal = await readCamera(page);
      expect(afterReveal.zoom).toBeGreaterThanOrEqual(1.15);
      const forces = page.getByRole("button", { name: "Earth forces overlay" });
      await forces.click();
      await expect.poll(async () => (await readCamera(page)).zoom).toBeGreaterThanOrEqual(1.15);
      await forces.click();
      await expect.poll(async () => (await readCamera(page)).zoom).toBeGreaterThanOrEqual(1.15);
      const afterToggle = await readCamera(page);
      expect(afterToggle.zoom).toBeGreaterThanOrEqual(1.15);
      expect(afterToggle.zoom).toBeLessThanOrEqual(3.8);
    });
  }

  test("scrolling the field note does not move the globe camera", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedPlay(page);
    await page.goto("/play?specimen=whale-shark");
    await openGlobe(page);
    await revealGuess(page);
    await page.getByTestId("field-note-toggle").click();
    const scroll = page.getByTestId("field-note-sheet-scroll");
    await expect(scroll).toBeVisible();
    const before = await readCamera(page);
    await scroll.evaluate((el) => {
      (el as HTMLElement).scrollTop = 80;
    });
    await expect.poll(async () => scroll.evaluate((el) => (el as HTMLElement).scrollTop)).toBeGreaterThan(0);
    const after = await readCamera(page);
    expect(after.lng).toBeCloseTo(before.lng, 5);
    expect(after.lat).toBeCloseTo(before.lat, 5);
    expect(after.zoom).toBeCloseTo(before.zoom, 5);
  });
});
