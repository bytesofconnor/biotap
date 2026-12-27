import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";

const ARTIFACTS = "/opt/cursor/artifacts";
const CAPTURE_ARTIFACTS = process.env.CAPTURE_ARTIFACTS === "1";

async function seedGuest(page: Page) {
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

async function seedAuthView(page: Page, state: "signed-in" | "loading" | "guest") {
  await seedGuest(page);
  await page.addInitScript((authState) => {
    window.localStorage.setItem("biotap:e2e:auth", authState);
  }, state);
}

async function shot(page: Page, name: string) {
  if (!CAPTURE_ARTIFACTS) return;
  fs.mkdirSync(ARTIFACTS, { recursive: true });
  await page.screenshot({ path: `${ARTIFACTS}/${name}.png`, fullPage: false });
}

async function waitForServiceWorker(page: Page) {
  await page.waitForFunction(async () => {
    if (!("serviceWorker" in navigator)) return false;
    const registration = await navigator.serviceWorker.ready;
    return Boolean(registration.active);
  });
}

test.describe("profile auth persistence and certification cards", () => {
  for (const viewport of [
    { name: "390", width: 390, height: 844 },
    { name: "1280", width: 1280, height: 800 },
  ] as const) {
    test(`guest profile keeps the one-line sign-in prompt at ${viewport.name}`, async ({ page }) => {
      await seedAuthView(page, "guest");
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/profile");
      await expect(page.getByTestId("profile-guest-progress-note")).toBeVisible();
      await expect(page.getByTestId("profile-guest-progress-note")).toContainText(
        "Sign in with Google to keep your progress across devices.",
      );
      await expect(page.getByTestId("google-signin-card")).toBeVisible();
      await shot(page, `profile_guest_prompt_${viewport.name}`);
    });

    test(`signed-in profile hides guest Google prompts at ${viewport.name}`, async ({ page }) => {
      await seedAuthView(page, "signed-in");
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/profile");
      await expect(page.getByRole("heading", { name: "Field modes" })).toBeVisible();
      await expect(page.getByTestId("profile-guest-progress-note")).toHaveCount(0);
      await expect(page.getByTestId("profile-guest-sign-in")).toHaveCount(0);
      await expect(page.getByTestId("google-signin-card")).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Continue with Google" })).toHaveCount(0);
      await expect(page.getByText("Carry your streak and Field Atlas across devices")).toHaveCount(0);
      await shot(page, `profile_signed_in_${viewport.name}`);
    });

    test(`auth loading does not flash guest sign-in chrome at ${viewport.name}`, async ({ page }) => {
      await seedAuthView(page, "loading");
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/profile");
      await expect(page.getByRole("heading", { name: "Field modes" })).toBeVisible();
      await expect(page.getByTestId("profile-guest-progress-note")).toHaveCount(0);
      await expect(page.getByTestId("google-signin-card")).toHaveCount(0);
    });

    test(`certification cards are distinct exam links at ${viewport.name}`, async ({ page }) => {
      await seedGuest(page);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/profile");
      const paths = page.getByTestId("profile-paths");
      await expect(paths.getByRole("heading", { name: "Field Certifications" })).toBeVisible();

      const easy = page.getByTestId("cert-easy");
      const medium = page.getByTestId("cert-medium");
      const hard = page.getByTestId("cert-hard");
      await expect(easy).toHaveAttribute("href", "/paths/exam/easy");
      await expect(medium).toHaveAttribute("href", "/paths/exam/medium");
      await expect(hard).toHaveAttribute("href", "/paths/exam/hard");
      await expect(easy).toContainText("Take Exam →");
      await expect(page.getByTestId("cert-seal-easy")).toBeVisible();
      await expect(page.getByTestId("cert-seal-medium")).toBeVisible();
      await expect(page.getByTestId("cert-seal-hard")).toBeVisible();

      const sealMarkup = await page.evaluate(() =>
        ["easy", "medium", "hard"].map((tier) => document.querySelector(`[data-testid="cert-seal-${tier}"]`)?.innerHTML ?? ""),
      );
      expect(new Set(sealMarkup).size).toBe(3);

      await paths.scrollIntoViewIfNeeded();
      await shot(page, `profile_certifications_${viewport.name}`);
      await easy.click();
      await expect(page).toHaveURL(/\/paths\/exam\/easy/);
    });
  }

  test("service worker lets the OAuth ?code= callback reach the network", async ({ page }) => {
    await seedGuest(page);
    await page.goto("/profile", { waitUntil: "domcontentloaded" });
    await waitForServiceWorker(page);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

    const response = await page.goto("/profile?code=e2e-oauth-callback", { waitUntil: "domcontentloaded" });
    expect(response?.fromServiceWorker()).toBeFalsy();
    await expect(page.getByRole("heading", { name: "Field modes" })).toBeVisible();
  });
});
