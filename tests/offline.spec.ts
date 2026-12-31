import { expect, test } from "./biotap-test";

async function seedStorage(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:e2e:specimens3d", "1");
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
  });
}

async function waitForServiceWorker(page: import("@playwright/test").Page) {
  await page.waitForFunction(async () => {
    if (!("serviceWorker" in navigator)) return false;
    const registration = await navigator.serviceWorker.ready;
    return Boolean(registration.active);
  });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller) || document.readyState === "complete");
  await page.evaluate(async () => {
    if (!navigator.serviceWorker.controller) {
      await navigator.serviceWorker.ready;
    }
  });
}

test("plays Daily 5 offline after Download for Flight", async ({ page, context }) => {
  await seedStorage(page);
  await page.goto("/play?specimen=snow-leopard", { waitUntil: "domcontentloaded" });
  await waitForServiceWorker(page);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.getByTestId("header-menu").click();
  await page.getByTestId("download-for-flight").click();
  await expect(page.getByTestId("download-for-flight")).toContainText("Flight Ready", { timeout: 120_000 });

  const cached = await page.evaluate(async () => {
    const tiles = await caches.open("biotap-tiles-v1");
    const media = await caches.open("biotap-media-v1");
    const assets = await caches.open("biotap-assets-v1");
    const shell = await caches.open("biotap-shell-v1");
    return {
      tile: Boolean(await tiles.match("/offline-tiles/0/0/0.webp")),
      model: Boolean(await media.match("/models/snow-leopard.b5bf423f.glb")),
      play: Boolean((await shell.match("/play", { ignoreSearch: true })) || (await assets.match("/play"))),
    };
  });
  expect(cached.tile).toBe(true);
  expect(cached.model).toBe(true);
  const nextChunks = await page.evaluate(async () => {
    const assets = await caches.open("biotap-assets-v1");
    return (await assets.keys()).filter((request) => request.url.includes("/_next/static/")).length;
  });
  expect(nextChunks).toBeGreaterThan(10);

  await context.setOffline(true);

  for (const path of [
    "/play",
    "/play?specimen=snow-leopard",
    "/play/daily",
    "/atlas",
    "/profile",
    "/stats",
    "/archive",
    "/connections",
    "/cousins",
    "/transect",
    "/birds",
    "/paths",
    "/scan",
    "/rankings",
  ]) {
    const response = await page.goto(path, { waitUntil: "domcontentloaded" });
    expect(response, path).toBeTruthy();
    expect(response?.ok() || response?.status() === 200 || response?.fromServiceWorker()).toBeTruthy();
    await expect(page.locator("body")).not.toContainText("Safari cannot open the page");
    await expect(page.locator("body")).not.toContainText("No internet");
    await expect(page.locator("body")).not.toContainText("ERR_INTERNET_DISCONNECTED");
  }

  await page.goto("/play?specimen=snow-leopard", { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("offline-flight-pill")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Snow Leopard" })).toBeVisible();
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("offline-flight-pill")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Snow Leopard" })).toBeVisible();
  await expect(page.locator('[data-testid="specimen-3d-canvas"], [data-testid="specimen-3d-host"]').first()).toBeVisible({
    timeout: 20_000,
  });
  await page.getByTestId("place-pin-cta").click();
  const canvas = page.locator(".maplibregl-canvas").first();
  await expect(canvas).toBeVisible({ timeout: 20_000 });
  const box = await canvas.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThan(0);
  expect(box?.height ?? 0).toBeGreaterThan(0);

  const usedOfflineTiles = await page.evaluate(async () => {
    const cache = await caches.open("biotap-tiles-v1");
    const local = await cache.match("/offline-tiles/0/0/0.webp", { ignoreVary: true });
    const remote = await fetch(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/1/1",
    );
    const parent = await fetch("/offline-tiles/5/3/2.webp");
    return {
      local: Boolean(local),
      remoteOk: remote.ok,
      remoteType: remote.headers.get("content-type") ?? "",
      remoteBytes: (await remote.arrayBuffer()).byteLength,
      parentOk: parent.ok,
      parentBytes: (await parent.arrayBuffer()).byteLength,
    };
  });
  expect(usedOfflineTiles.local).toBe(true);
  expect(usedOfflineTiles.remoteOk).toBe(true);
  expect(usedOfflineTiles.remoteBytes).toBeGreaterThan(100);
  expect(usedOfflineTiles.parentOk).toBe(true);
  expect(usedOfflineTiles.parentBytes).toBeGreaterThan(100);

  const modelOk = await page.evaluate(async () => {
    const response = await fetch("/models/snow-leopard.b5bf423f.glb");
    return response.ok && (await response.arrayBuffer()).byteLength > 1000;
  });
  expect(modelOk).toBe(true);

  await canvas.click({ position: { x: Math.round((box?.width ?? 200) / 2), y: Math.round((box?.height ?? 200) / 2) } });
  await page.getByTestId("why-here-skip").click();
  await expect(page.getByRole("button", { name: /Next Round|Start Daily 5|See Score/ })).toBeVisible({ timeout: 15_000 });
  const stored = await page.evaluate(() => window.localStorage.getItem("biotap:v1:atlas"));
  expect(stored).toBeTruthy();
});

test("opens /play?specimen=snow-leopard offline from a cached /play shell", async ({ page, context }) => {
  await seedStorage(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await waitForServiceWorker(page);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.getByTestId("header-menu").click();
  await page.getByTestId("download-for-flight").click();
  await expect(page.getByTestId("download-for-flight")).toContainText("Flight Ready", { timeout: 120_000 });

  await context.setOffline(true);
  const response = await page.goto("/play?specimen=snow-leopard", { waitUntil: "domcontentloaded" });
  expect(response?.ok() || response?.fromServiceWorker()).toBeTruthy();
  await expect(page.getByTestId("offline-flight-pill")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Snow Leopard" })).toBeVisible({ timeout: 15_000 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Snow Leopard" })).toBeVisible({ timeout: 15_000 });
  await page.getByTestId("place-pin-cta").click();
  await expect(page.locator(".maplibregl-canvas").first()).toBeVisible({ timeout: 20_000 });
});
