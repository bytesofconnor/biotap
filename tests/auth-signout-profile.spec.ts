import { expect, test, type Page } from "./biotap-test";
import fs from "node:fs";

const ARTIFACTS = "/opt/cursor/artifacts";
const CAPTURE_ARTIFACTS = process.env.CAPTURE_ARTIFACTS === "1";

async function seedPopulated(page: Page, once = false) {
  await page.addInitScript((seedOnce) => {
    if (seedOnce && window.sessionStorage.getItem("__e2eSeeded") === "1") return;
    if (seedOnce) window.sessionStorage.setItem("__e2eSeeded", "1");
    window.localStorage.setItem("biotap:e2e:specimens3d", "1");
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    window.localStorage.setItem("biotap:v1:player", "local-connor-profile");
    window.localStorage.setItem("biotap:v1:displayName", "Naturalist #7048");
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
    window.localStorage.setItem(
      "biotap:v1:runs",
      JSON.stringify([
        {
          id: "daily-done",
          date: "2026-12-27",
          mode: "daily",
          puzzleNumber: 1,
          guesses: Array.from({ length: 5 }, () => ({
            speciesId: "snow-leopard",
            tap: { lng: 0, lat: 0 },
            usedPhotoHint: false,
            distanceKm: 40,
            insideRange: false,
            tappedRealm: null,
            baseScore: 80,
            multiplier: 1,
            points: 80,
            percent: 80,
          })),
          totalScore: 812,
          maxScore: 1000,
          perfects: 0,
          completedAt: "2026-12-27T12:00:00.000Z",
        },
      ]),
    );
    window.localStorage.setItem(
      "biotap:v1:atlas",
      JSON.stringify([
        {
          speciesId: "snow-leopard",
          discoveredAt: "2026-12-27T12:00:00.000Z",
          bestPercent: 92,
          bestPoints: 92,
          timesSeen: 1,
          lastMode: "daily",
        },
      ]),
    );
    window.localStorage.setItem(
      "biotap:v1:stats",
      JSON.stringify({
        streak: { current: 4, best: 6, lastCompletedDate: "2026-12-27" },
        totalRuns: 4,
        totalPerfects: 0,
        bestDailyScore: 812,
        birdsRuns: 0,
      }),
    );
    window.localStorage.setItem(
      "biotap:v1:transect",
      JSON.stringify({
        daily: {
          "2026-12-27": {
            date: "2026-12-27",
            mode: "daily",
            puzzleNumber: 1,
            speciesIds: [],
            guesses: [],
            totalScore: 358,
            completedAt: "2026-12-27T13:00:00.000Z",
          },
        },
        practice: null,
      }),
    );
    window.localStorage.setItem(
      "biotap:v1:cousinsRuns",
      JSON.stringify([
        {
          date: "2026-12-27",
          puzzleNumber: 1,
          mode: "daily",
          pairIds: ["a", "b", "c", "d", "e"],
          guesses: [],
          score: 4,
          completedAt: "2026-12-27T13:10:00.000Z",
        },
      ]),
    );
    window.localStorage.setItem(
      "biotap:v1:connections",
      JSON.stringify({
        runs: {
          "2026-12-27": {
            date: "2026-12-27",
            puzzleId: "daily",
            selected: [],
            remaining: [],
            shuffleNonce: 0,
            solvedGroupIds: ["g1", "g2", "g3"],
            mistakes: 0,
            guesses: [],
            status: "won",
            completedAt: "2026-12-27T13:20:00.000Z",
          },
        },
        streak: { current: 1, best: 1, lastWonDate: "2026-12-27" },
      }),
    );
  }, once);
}

async function shot(page: Page, name: string) {
  if (!CAPTURE_ARTIFACTS) return;
  fs.mkdirSync(ARTIFACTS, { recursive: true });
  await page.screenshot({ path: `${ARTIFACTS}/${name}.png`, fullPage: false });
}

async function waitForSignaturePortrait(page: Page) {
  await expect(page.getByTestId("signature-species-canvas")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("profile-avatar-medallion").locator(".opacity-0")).toHaveCount(1);
}

test.describe("auth sign-out, silent sync copy, and profile avatar", () => {
  for (const viewport of [
    { name: "375", width: 375, height: 812 },
    { name: "390", width: 390, height: 844 },
    { name: "1280", width: 1280, height: 800 },
  ] as const) {
    test(`profile field modes stay crisp and avatar framed at ${viewport.name}`, async ({ page }) => {
      await seedPopulated(page);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/profile");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Naturalist #7048");
      const identity = await page.getByTestId("profile-identity-row").innerText();
      expect(identity.match(/#7048/g)?.length ?? 0).toBe(1);

      const fieldModes = page.getByTestId("profile-field-modes");
      await expect(fieldModes).toBeVisible();
      await expect(fieldModes).not.toContainText(/sync|live field log|stay on this device|face-off is saved/i);
      await expect(fieldModes.getByText("Dec 27")).toHaveCount(3);
      await expect(fieldModes.getByText("Vertical Transect")).toBeVisible();
      await expect(fieldModes.getByText("358/500")).toBeVisible();
      await expect(fieldModes.getByText("Relatives or Lookalikes")).toBeVisible();
      await expect(fieldModes.getByText("4/5")).toBeVisible();
      await expect(fieldModes.getByText("BioConnections")).toBeVisible();
      await expect(fieldModes.getByText("3/3")).toBeVisible();
      await expect(page.getByText("Synced across your devices")).toHaveCount(0);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);

      const medallion = page.getByTestId("profile-avatar-medallion");
      await expect(medallion).toBeVisible();
      await waitForSignaturePortrait(page);
      await shot(page, `profile-avatar-${viewport.name}`);
      if (CAPTURE_ARTIFACTS) {
        await medallion.screenshot({ path: `${ARTIFACTS}/profile-medallion-${viewport.name}.png` });
        await fieldModes.scrollIntoViewIfNeeded();
        await shot(page, `profile-field-modes-${viewport.name}`);
      }
    });
  }

  test("sign-out transition clears account progress and lands signed out", async ({ page }) => {
    await seedPopulated(page, true);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/profile");
    await expect(page.getByText("812").first()).toBeVisible();
    await expect(page.getByTestId("profile-species-kpi")).toHaveText("1/750");

    await page.evaluate(() => window.dispatchEvent(new Event("biotap:sign-out")));
    await expect(page.getByTestId("sign-out-transition")).toBeVisible();
    await expect(page.getByTestId("sign-out-transition")).toContainText(/Signing out|Field log closed/);
    await shot(page, "sign-out-transition-390");

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("sign-out-transition")).toHaveCount(0);
    await page.goto("/profile");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Naturalist");
    await expect(page.getByText("812")).toHaveCount(0);
    await expect(page.getByTestId("profile-species-kpi")).toHaveText("0/750");
    await expect(page.getByText("No field-mode finishes yet")).toBeVisible();
    await expect(page.getByTestId("account-strip")).toHaveCount(0);
    await waitForSignaturePortrait(page);
    await shot(page, "profile-signed-out-390");
  });

  test("wide and tall signature species stay inside the circular medallion", async ({ page }) => {
    await seedPopulated(page);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const speciesId of ["wandering-albatross", "whale-shark"] as const) {
      await page.addInitScript((id) => {
        window.localStorage.setItem(
          "biotap:v1:fieldDossier",
          JSON.stringify({
            displayName: "Naturalist #7048",
            bio: "",
            homeRealm: "",
            favoriteTaxon: "",
            avatarEmblem: "compass",
            avatarColor: "brass",
            avatarMode: "species",
            signatureSpeciesId: id,
          }),
        );
      }, speciesId);
      await page.goto("/profile");
      await waitForSignaturePortrait(page);
      await shot(page, `profile-avatar-${speciesId}-390`);
      if (CAPTURE_ARTIFACTS) {
        await page.getByTestId("profile-avatar-medallion").screenshot({
          path: `${ARTIFACTS}/profile-medallion-${speciesId}-390.png`,
        });
      }
    }
  });
});
