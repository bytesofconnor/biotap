import { expect, test, type Page } from "@playwright/test";

const ATLAS_SPECIES = [
  {
    speciesId: "african-grey-parrot",
    discoveredAt: "2026-12-22T12:00:00.000Z",
    bestPercent: 90,
    bestPoints: 90,
    timesSeen: 1,
    lastMode: "daily",
  },
  {
    speciesId: "atlantic-puffin",
    discoveredAt: "2026-12-22T12:00:00.000Z",
    bestPercent: 88,
    bestPoints: 88,
    timesSeen: 1,
    lastMode: "daily",
  },
] as const;

const PARROT_CENTROID = { lng: 13.975, lat: -0.635 };

async function seedAtlas(page: Page) {
  await page.addInitScript((atlas) => {
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    window.localStorage.setItem("biotap:v1:atlas", JSON.stringify(atlas));
    window.localStorage.setItem("biotap.latLines", "1");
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
  }, ATLAS_SPECIES);
}

async function waitForGlobe(page: Page) {
  await page.locator('[data-testid="atlas-globe-stage"] canvas, [data-testid="play-globe-frame"] canvas').first().waitFor();
  await page.waitForFunction(() => {
    const host = document.querySelector(".maplibregl-map") as (HTMLElement & { biotapMap?: unknown }) | null;
    return Boolean(host?.biotapMap);
  });
}

async function jumpGlobe(page: Page, lng: number, lat: number) {
  await page.evaluate(
    ([nextLng, nextLat]) => {
      const host = document.querySelector(".maplibregl-map") as HTMLElement & {
        biotapMap?: { jumpTo: (opts: { center: [number, number] }) => void };
      };
      const map = host?.biotapMap;
      if (!map) throw new Error("MapLibre map is not ready");
      map.jumpTo({ center: [nextLng, nextLat] });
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
      return dLng < 1.5 && Math.abs(center.lat - nextLat) < 1.5;
    },
    [lng, lat] as const,
  );
}

async function overflowWidth(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

async function markerState(page: Page, selector: string) {
  return page.locator(selector).evaluate((el) => {
    const marker = (el.closest(".maplibregl-marker") ?? el) as HTMLElement;
    const style = window.getComputedStyle(marker);
    return {
      opacity: Number.parseFloat(style.opacity || "1"),
      visibility: style.visibility,
      pointerEvents: style.pointerEvents,
      covered: marker.classList.contains("maplibregl-marker-covered"),
    };
  });
}

test.describe("globe horizon occlusion", () => {
  test("atlas dots stay on the facing hemisphere and hide after a 180° spin", async ({ page }) => {
    await seedAtlas(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas");
    await waitForGlobe(page);
    const pin = page.getByTestId("atlas-pin-african-grey-parrot");
    await expect(pin).toBeVisible();

    await jumpGlobe(page, PARROT_CENTROID.lng, PARROT_CENTROID.lat);
    await expect(pin).toBeVisible();
    const facing = await markerState(page, '[data-testid="atlas-pin-african-grey-parrot"]');
    expect(facing.covered).toBe(false);
    expect(facing.opacity).toBeGreaterThan(0.9);
    expect(facing.pointerEvents).not.toBe("none");
    await expect(pin).toHaveCSS("cursor", "pointer");

    await pin.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("heading", { name: "African Grey Parrot" })).toBeVisible();
    await page.getByTestId("atlas-species-close").click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await jumpGlobe(page, PARROT_CENTROID.lng + 180, PARROT_CENTROID.lat);
    await expect
      .poll(async () => markerState(page, '[data-testid="atlas-pin-african-grey-parrot"]'))
      .toMatchObject({ covered: true, pointerEvents: "none" });
    const hidden = await markerState(page, '[data-testid="atlas-pin-african-grey-parrot"]');
    expect(hidden.opacity).toBeLessThan(0.05);
    expect(hidden.visibility).toBe("hidden");
    await expect(pin).toBeHidden();

    const box = await pin.boundingBox();
    if (box) {
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    }
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("atlas dots keep a 44px hit slop and clustered New Zealand dots open a picker", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("biotap:v1:tutorialDone", "1");
      window.localStorage.setItem("biotap.latLines", "1");
      window.localStorage.setItem(
        "biotap:v1:atlas",
        JSON.stringify([
          {
            speciesId: "african-grey-parrot",
            discoveredAt: "2026-12-22T12:00:00.000Z",
            bestPercent: 90,
            bestPoints: 90,
            timesSeen: 1,
            lastMode: "daily",
          },
          {
            speciesId: "kea",
            discoveredAt: "2026-12-22T12:00:00.000Z",
            bestPercent: 88,
            bestPoints: 88,
            timesSeen: 1,
            lastMode: "daily",
          },
          {
            speciesId: "kakapo",
            discoveredAt: "2026-12-22T12:00:00.000Z",
            bestPercent: 86,
            bestPoints: 86,
            timesSeen: 1,
            lastMode: "daily",
          },
          {
            speciesId: "tuatara",
            discoveredAt: "2026-12-22T12:00:00.000Z",
            bestPercent: 84,
            bestPoints: 84,
            timesSeen: 1,
            lastMode: "daily",
          },
        ]),
      );
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas");
    await waitForGlobe(page);

    await jumpGlobe(page, PARROT_CENTROID.lng, PARROT_CENTROID.lat);
    const parrot = page.getByTestId("atlas-pin-african-grey-parrot");
    await expect(parrot).toBeVisible();
    const parrotBox = await parrot.boundingBox();
    expect(parrotBox).toBeTruthy();
    expect(parrotBox!.width).toBeGreaterThanOrEqual(44);
    expect(parrotBox!.height).toBeGreaterThanOrEqual(44);
    await page.mouse.click(parrotBox!.x + parrotBox!.width / 2 + 16, parrotBox!.y + parrotBox!.height / 2);
    await expect(page.getByRole("heading", { name: "African Grey Parrot" })).toBeVisible();
    await expect(parrot).toHaveClass(/is-selected/);
    await page.getByTestId("atlas-species-close").click();

    await jumpGlobe(page, 170.5, -43.5);
    const kea = page.getByTestId("atlas-pin-kea");
    await expect(kea).toBeVisible();
    const keaBox = await kea.boundingBox();
    expect(keaBox).toBeTruthy();
    await page.mouse.click(keaBox!.x + keaBox!.width / 2, keaBox!.y + keaBox!.height / 2);
    const picker = page.getByTestId("atlas-cluster-picker");
    await expect(picker).toBeVisible();
    await expect(picker).toContainText("species here");
    const option = page.getByTestId("atlas-cluster-option-kea");
    const optionBox = await option.boundingBox();
    expect(optionBox!.height).toBeGreaterThanOrEqual(44);
    expect(await option.evaluate((node) => getComputedStyle(node).cursor)).toBe("pointer");
    await option.click();
    await expect(page.getByRole("heading", { name: "Kea" })).toBeVisible();
  });

  test("latitude labels stay inside the globe card at 390 and 360", async ({ page }) => {
    await seedAtlas(page);
    for (const size of [
      { width: 390, height: 844 },
      { width: 360, height: 800 },
    ] as const) {
      await page.setViewportSize(size);
      await page.goto("/atlas");
      await waitForGlobe(page);
      await expect(page.getByTestId("lat-guide-label-cancer")).toBeVisible();
      const stage = await page.getByTestId("atlas-globe-stage").boundingBox();
      expect(stage).toBeTruthy();
      for (const id of ["cancer", "capricorn", "equator", "arctic", "antarctic"] as const) {
        const label = page.getByTestId(`lat-guide-label-${id}`);
        if (!(await label.isVisible().catch(() => false))) continue;
        const box = await label.boundingBox();
        expect(box, id).toBeTruthy();
        expect(box!.x).toBeGreaterThanOrEqual(stage!.x - 1);
        expect(box!.x + box!.width).toBeLessThanOrEqual(stage!.x + stage!.width + 1);
        expect(box!.x + box!.width).toBeLessThanOrEqual(size.width + 1);
      }
      expect(await overflowWidth(page)).toBeLessThanOrEqual(1);
    }
  });

  test("play guess pin hides when the globe is spun to the far side", async ({ page }) => {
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
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/play/daily");
    const canvas = page.locator('[data-testid="play-globe-frame"] canvas').first();
    const cta = page.getByTestId("place-pin-cta");
    await expect
      .poll(async () => (await canvas.isVisible().catch(() => false)) || (await cta.isVisible().catch(() => false)))
      .toBe(true);
    if (await cta.isVisible().catch(() => false)) {
      await cta.click();
    }
    await canvas.waitFor({ state: "visible" });
    await waitForGlobe(page);

    await jumpGlobe(page, 18, 16);
    const canvasBox = await canvas.boundingBox();
    expect(canvasBox).toBeTruthy();
    await canvas.click({ position: { x: canvasBox!.width / 2, y: canvasBox!.height / 2 } });
    const guessPin = page.locator(".globe-pin").first();
    await expect(guessPin).toBeVisible();

    const facing = await markerState(page, ".globe-pin");
    expect(facing.covered).toBe(false);
    expect(facing.opacity).toBeGreaterThan(0.9);

    await jumpGlobe(page, 18 + 180, 16);
    await expect
      .poll(async () => markerState(page, ".globe-pin"))
      .toMatchObject({ covered: true, pointerEvents: "none" });
    const hidden = await markerState(page, ".globe-pin");
    expect(hidden.opacity).toBeLessThan(0.05);
    await expect(guessPin).toBeHidden();
  });
});
