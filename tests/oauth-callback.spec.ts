import { expect, test, type Page } from "./biotap-test";

async function seedGuest(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
  });
}

async function waitForServiceWorker(page: Page) {
  await page.waitForFunction(async () => {
    if (!("serviceWorker" in navigator)) return false;
    const registration = await navigator.serviceWorker.ready;
    return Boolean(registration.active);
  });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller) || document.readyState === "complete");
  if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) {
    await page.reload({ waitUntil: "domcontentloaded" });
  }
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
}

test.describe("Google OAuth callback and service worker", () => {
  test("OAuth ?code= callback is not served from the service worker cache", async ({ page }) => {
    await seedGuest(page);
    await page.goto("/profile", { waitUntil: "domcontentloaded" });
    await waitForServiceWorker(page);

    const response = await page.goto("/profile?code=e2e-oauth-callback", { waitUntil: "domcontentloaded" });
    expect(response?.fromServiceWorker()).toBeFalsy();
    await expect(page.getByRole("heading", { name: "Field modes" })).toBeVisible();
  });

  test("OAuth 307 after ?code= is followed by the browser even with a controlling worker", async ({ page, context }) => {
    await seedGuest(page);
    await page.goto("/profile", { waitUntil: "domcontentloaded" });
    await waitForServiceWorker(page);

    await context.route("**/profile?code=*", async (route) => {
      await route.fulfill({
        status: 307,
        headers: {
          Location: "/profile",
          "Cache-Control": "no-store",
        },
      });
    });

    const response = await page.goto("/profile?code=e2e-oauth-redirect", { waitUntil: "domcontentloaded" });
    expect(page.url()).toMatch(/\/profile$/);
    expect(page.url()).not.toContain("code=");
    expect(response?.fromServiceWorker()).toBeFalsy();
    await expect(page.getByRole("heading", { name: "Field modes" })).toBeVisible();
  });

  test("a redirected navigation still lands on the destination while the worker controls the page", async ({ page }) => {
    await seedGuest(page);
    await page.goto("/profile", { waitUntil: "domcontentloaded" });
    await waitForServiceWorker(page);

    await page.goto("/stats", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByRole("heading", { name: "Field modes" })).toBeVisible();
  });
});
