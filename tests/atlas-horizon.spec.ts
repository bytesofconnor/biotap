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
    await page.goto("/play");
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
