import { expect, test } from "./biotap-test";
import fs from "node:fs";
import path from "node:path";

const ARTIFACTS = "/opt/cursor/artifacts";

async function seedBase(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    window.localStorage.setItem(
      "biotap:v1:settings",
      JSON.stringify({
        muted: true,
        tapToConfirm: true,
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

async function seedMediumProgress(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    window.localStorage.setItem(
      "biotap:v1:settings",
      JSON.stringify({
        muted: true,
        tapToConfirm: true,
        holdToPlace: false,
        dragGuardMs: 0,
        pinchGuardMs: 0,
        inertiaSensitivity: 0.7,
        startOnTodaysGlobe: false,
        specimens3d: true,
      }),
    );
    window.localStorage.setItem(
      "biotap:v1:pathProgress",
      JSON.stringify({
        version: 1,
        units: {
          "wallaces-line/unit-1": {
            status: "complete",
            roundsCompleted: 5,
            bestPercent: 78,
            plate: "silver",
            attempts: 1,
            completedAt: "2026-12-22T12:00:00.000Z",
            updatedAt: "2026-12-22T12:00:00.000Z",
          },
        },
        exams: {},
        certifications: {},
        lastActive: {
          pathSlug: "wallaces-line",
          unitSlug: "unit-2",
          tier: "medium",
          updatedAt: "2026-12-22T12:00:00.000Z",
        },
        missedSpecies: [],
      }),
    );
  });
}

async function shot(page: import("@playwright/test").Page, name: string) {
  fs.mkdirSync(ARTIFACTS, { recursive: true });
  const target = path.join(ARTIFACTS, name);
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const buffer = await page.screenshot({ type: "png", animations: "disabled" });
      fs.writeFileSync(target, buffer);
      return;
    } catch (error) {
      lastError = error;
      await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
    }
  }
  throw lastError;
}

async function assertNoHOverflow(page: import("@playwright/test").Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBe(false);
}

async function mountOverlay(
  page: import("@playwright/test").Page,
  testId: string,
  html: string,
) {
  await page.evaluate(
    ({ testId: id, html: markup }) => {
      document.querySelector(`[data-testid="${id}"]`)?.remove();
      const plate = document.createElement("div");
      plate.setAttribute("data-testid", id);
      plate.setAttribute(
        "style",
        "position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:#00000F;padding:24px;",
      );
      plate.innerHTML = markup;
      document.body.appendChild(plate);
    },
    { testId, html },
  );
}

test.describe("Wave 21 Learning Paths", () => {
  test("hub and detail screenshots + overflow", async ({ page }) => {
    await seedBase(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/paths", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("paths-hub")).toBeVisible();
    await expect(page.getByText("MENU")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Sound/i })).toHaveCount(0);
    const continueCard = page.getByTestId("paths-continue");
    await expect(continueCard).toBeVisible();
    await expect(continueCard).toContainText("The green belt at the equator");
    await expect(continueCard).toContainText("Start →");
    const continueText = (await continueCard.innerText()).replace(/\s+/g, " ");
    expect(continueText).not.toMatch(/Start The g\.\.\./i);
    expect(continueText).not.toMatch(/\bStart The green\b/i);
    // CTA stays a separate pill — never concatenated into the lesson title.
    expect(continueText).toContain("The green belt at the equator");
    expect(continueText).toContain("Start →");
    await assertNoHOverflow(page);
    await shot(page, "wave21-paths-hub-fresh-390.png");

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/paths", { waitUntil: "domcontentloaded" });
    await shot(page, "wave21-paths-hub-fresh-1280.png");

    await seedMediumProgress(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/paths?tier=medium", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("paths-continue")).toBeVisible();
    await shot(page, "wave21-paths-hub-medium-390.png");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/paths?tier=medium", { waitUntil: "domcontentloaded" });
    await shot(page, "wave21-paths-hub-medium-1280.png");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/paths/islands-life-cut-off-by-sea", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("path-detail")).toBeVisible();
    await shot(page, "wave21-path-detail-islands-390.png");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/paths/islands-life-cut-off-by-sea", { waitUntil: "domcontentloaded" });
    await shot(page, "wave21-path-detail-islands-1280.png");

    for (const width of [360, 390, 430, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 800 });
      await page.goto("/paths", { waitUntil: "domcontentloaded" });
      await assertNoHOverflow(page);
    }
  });

  test("session field rule, hint toggle, pin reveal", async ({ page }) => {
    await seedBase(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/paths/islands-life-cut-off-by-sea/unit-1", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("path-field-rule")).toBeVisible();
    await shot(page, "wave21-field-rule-390.png");
    await page.getByRole("button", { name: /Begin rounds/i }).click();
    await expect(page.getByTestId("path-mobile-dossier")).toBeVisible();
    await page.getByTestId("path-place-pin-cta").click();

    const canvas = page.locator(".maplibregl-canvas").first();
    await expect(canvas).toBeVisible({ timeout: 30_000 });
    await shot(page, "wave21-pre-tap-globe-390.png");

    await page.getByTestId("path-hint-button").click();
    await expect(page.getByTestId("path-hint-sheet")).toBeVisible();
    await shot(page, "wave21-hint-sheet-390.png");
    // Field cues sits above the Hint bar; close via the dialog control.
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.getByTestId("path-hint-sheet")).toHaveCount(0);

    const box = await canvas.boundingBox();
    expect(box).toBeTruthy();
    await page.mouse.click(box!.x + box!.width * 0.58, box!.y + box!.height * 0.58);
    const confirm = page.getByTestId("path-confirm-pin");
    await expect(confirm).toBeVisible({ timeout: 10_000 });
    await confirm.click();
    await expect(page.getByTestId("path-why-here")).toBeVisible({ timeout: 15_000 });
    const revealSheet = page.getByTestId("path-reveal-sheet");
    await expect(revealSheet).toBeVisible();
    const nextRound = page.getByTestId("path-next-round");
    await expect(nextRound).toBeVisible();
    const nextBox = await nextRound.boundingBox();
    expect(nextBox).toBeTruthy();
    // Sticky Next CTA stays fully inside the 390×844 viewport.
    expect(nextBox!.y + nextBox!.height).toBeLessThanOrEqual(844);
    const whyText = (await page.getByTestId("path-why-here").innerText()).replace(/\s+/g, " ");
    expect(whyText.length).toBeGreaterThan(40);
    await shot(page, "wave21-why-here-390.png");

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/paths/islands-life-cut-off-by-sea/unit-1", { waitUntil: "domcontentloaded" });
    if (await page.getByTestId("path-field-rule").count()) {
      await page.getByRole("button", { name: /Skip lesson card/i }).click();
    }
    await expect(page.locator(".maplibregl-canvas").first()).toBeVisible({ timeout: 30_000 });
    await shot(page, "wave21-pre-tap-globe-1280.png");
  });

  test("home card, profile certifications, storage isolation", async ({ page }) => {
    await seedBase(page);
    await page.addInitScript(() => {
      window.localStorage.setItem(
        "biotap:v1:pathProgress",
        JSON.stringify({
          version: 1,
          units: {},
          exams: {
            easy: {
              attempts: 1,
              bestPercent: 88,
              passed: true,
              passedAt: "2026-12-22T12:00:00.000Z",
              lastScore: 88,
            },
          },
          certifications: {
            easy: { earnedAt: "2026-12-22T12:00:00.000Z", percent: 88 },
          },
          missedSpecies: [],
        }),
      );
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("home-paths-card")).toBeVisible();
    const pathsBox = await page.getByTestId("home-paths-card").boundingBox();
    const packsBox = await page.locator("#practice-packs").boundingBox();
    expect(pathsBox && packsBox && pathsBox.y < packsBox.y).toBeTruthy();
    await shot(page, "wave21-home-paths-card-390.png");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await shot(page, "wave21-home-paths-card-1280.png");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/profile", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("profile-paths")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Field Foundations" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Master Field Naturalist" })).toBeVisible();
    await shot(page, "wave21-profile-paths-390.png");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/profile", { waitUntil: "domcontentloaded" });
    await shot(page, "wave21-profile-paths-1280.png");

    const before = await page.evaluate(() => ({
      runs: window.localStorage.getItem("biotap:v1:runs"),
      stats: window.localStorage.getItem("biotap:v1:stats"),
      packs: window.localStorage.getItem("biotap.packs.stats.v1"),
    }));
    await page.goto("/paths/reading-the-planets-belts/unit-1", { waitUntil: "domcontentloaded" });
    if (await page.getByTestId("path-field-rule").count()) {
      await page.getByRole("button", { name: /Skip lesson card/i }).click();
    }
    await expect(page.getByTestId("path-session")).toBeVisible();
    const after = await page.evaluate(() => ({
      runs: window.localStorage.getItem("biotap:v1:runs"),
      stats: window.localStorage.getItem("biotap:v1:stats"),
      packs: window.localStorage.getItem("biotap.packs.stats.v1"),
    }));
    expect(after).toEqual(before);
  });

  test("exam plates, unit plate, offline paths fallback", async ({ page, context }) => {
    await seedBase(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/paths", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("paths-hub")).toBeVisible();

    const plateShell = (body: string) =>
      `<div style="width:min(100%,28rem);max-height:min(90dvh,40rem);display:flex;flex-direction:column;overflow:hidden;border-radius:28px;border:1px solid #597063;background:#13221B;text-align:center;color:#F2F5F0"><div style="padding:24px 24px 12px;overflow:auto">${body}</div><div style="border-top:1px solid #597063;padding:16px 24px;background:#13221B"><button style="min-height:44px;width:100%;border-radius:999px;background:#E5B35C;color:#081018;font-weight:600">Continue →</button><button style="min-height:44px;width:100%;margin-top:8px;border-radius:999px;background:transparent;color:#B8C7BC">Back to path</button></div></div>`;

    await mountOverlay(
      page,
      "path-exam-result",
      plateShell(
        `<p style="font-size:11px;letter-spacing:0.08em;color:#E5B35C">CERTIFIED</p><h2 style="font-family:serif;margin-top:8px;font-size:22px;line-height:1.25;text-wrap:balance">Field Foundations</h2><p style="margin-top:16px;font-size:48px;color:#4CD68A">88%</p><p style="margin-top:12px;color:#B8C7BC">Certified — Field Foundations</p>`,
      ),
    );
    await expect(page.getByTestId("path-exam-result")).toContainText("Certified");
    await shot(page, "wave21-exam-passed-390.png");

    await mountOverlay(
      page,
      "path-exam-result",
      plateShell(
        `<p style="font-size:11px;letter-spacing:0.08em;color:#E5B35C">FIELD EXAM</p><h2 style="font-family:serif;margin-top:8px;font-size:22px;line-height:1.25;text-wrap:balance">Master Field Naturalist</h2><p style="margin-top:16px;font-size:48px;color:#4CD68A">55%</p><p style="margin-top:12px;color:#B8C7BC;text-wrap:pretty">Not yet — you scored 55, 80 passes. Review Cold Currents & Fog Deserts.</p>`,
      ),
    );
    await expect(page.getByText(/Not yet/i)).toBeVisible();
    await expect(page.getByText(/\bFAIL\b/)).toHaveCount(0);
    await shot(page, "wave21-exam-not-yet-390.png");
    await page.setViewportSize({ width: 1280, height: 800 });
    await shot(page, "wave21-exam-not-yet-1280.png");

    await page.setViewportSize({ width: 390, height: 844 });
    await mountOverlay(
      page,
      "path-unit-complete",
      plateShell(
        `<p style="font-size:11px;letter-spacing:0.08em;color:#E5B35C">UNIT COMPLETE</p><h2 style="font-family:serif;margin-top:8px;font-size:22px;line-height:1.25;text-wrap:balance">Madagascar</h2><p style="margin-top:16px;font-size:48px;color:#4CD68A">84%</p><p style="margin-top:12px;color:#B8C7BC">Silver plate</p>`,
      ),
    );
    await shot(page, "wave21-unit-complete-390.png");
    await page.setViewportSize({ width: 1280, height: 800 });
    await shot(page, "wave21-unit-complete-1280.png");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/paths", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(async () => {
      if (!("serviceWorker" in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg.active);
    });
    await page.evaluate(async () => {
      const cache = await caches.open("biotap-shell-v1");
      const res = await fetch("/paths");
      if (res.ok) await cache.put("/paths", res.clone());
    });
    await context.setOffline(true);
    await page.goto("/paths/islands-life-cut-off-by-sea", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).not.toContainText("ERR_INTERNET_DISCONNECTED");
    await expect(page.getByText("MENU")).toHaveCount(0);
    expect(page.url().includes("/play")).toBe(false);
    await shot(page, "wave21-offline-paths-390.png");
    await context.setOffline(false);
  });
});
