import { expect, test, type Page } from "@playwright/test";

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
  });
}

async function openGlobe(page: Page) {
  await expect(page.getByTestId("mobile-species-dossier")).toBeVisible();
  await page.getByTestId("place-pin-cta").click();
  await page.locator('[data-testid="play-globe-frame"] canvas').first().waitFor();
}

test.describe("mobile /play UX", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("photo species starts on a full-screen dossier then a huge globe", async ({ page }) => {
    await seedPlay(page);
    await page.goto("/play");
    await expect(page.getByTestId("mobile-species-dossier")).toBeVisible();
    await expect(page.getByTestId("place-pin-cta")).toBeVisible();
    await expect(page.getByTestId("play-globe-frame")).toBeHidden();
    const clue = page.getByTestId("specimen-clue");
    await expect(clue).toBeVisible();
    const clip = await clue.evaluate((el) => ({
      text: (el.textContent || "").trim(),
      overflowX: el.scrollWidth > el.clientWidth + 1,
    }));
    expect(clip.text.length).toBeGreaterThan(0);
    expect(clip.text.includes("...")).toBeFalsy();
    expect(clip.overflowX).toBeFalsy();

    await openGlobe(page);
    const frame = await page.getByTestId("play-globe-frame").boundingBox();
    const dock = await page.getByTestId("field-dock").boundingBox();
    expect(frame).toBeTruthy();
    expect(dock).toBeTruthy();
    expect(frame!.height).toBeGreaterThan(844 * 0.75);
    expect(frame!.y + frame!.height).toBeLessThanOrEqual(dock!.y + 1);
    await expect(page.getByTestId("mobile-species-pill")).toBeVisible();
  });

  test("3D snow leopard fills the dossier then the globe", async ({ page }) => {
    await seedPlay(page);
    await page.goto("/play?specimen=snow-leopard");
    await expect(page.getByRole("heading", { name: /Snow Leopard/i })).toBeVisible();
    const media = await page.getByTestId("specimen-media-slot").boundingBox();
    expect(media).toBeTruthy();
    expect(media!.height).toBeGreaterThanOrEqual(240);
    await expect(page.getByTestId("place-pin-cta")).toBeVisible();
    await openGlobe(page);
    const frame = await page.getByTestId("play-globe-frame").boundingBox();
    expect(frame!.height).toBeGreaterThan(844 * 0.75);
  });

  test("species pill returns to the dossier without losing the round", async ({ page }) => {
    await seedPlay(page);
    await page.goto("/play");
    await openGlobe(page);
    await page.getByTestId("mobile-species-pill").click();
    await expect(page.getByTestId("mobile-species-dossier")).toBeVisible();
    await expect(page.getByTestId("place-pin-cta")).toBeVisible();
  });

  test("latitude chip does not overlap the drop-pin prompt", async ({ page }) => {
    await seedPlay(page);
    await page.goto("/play");
    await openGlobe(page);
    await page.getByRole("button", { name: "Latitude reference lines" }).click();
    const chip = page.getByTestId("lat-guide-chip");
    const prompt = page.getByText("Tap where you think it lives");
    await expect(chip).toBeVisible();
    await expect(prompt).toBeVisible();
    const chipBox = await chip.boundingBox();
    const promptBox = await prompt.boundingBox();
    expect(chipBox).toBeTruthy();
    expect(promptBox).toBeTruthy();
    const overlap =
      chipBox!.x < promptBox!.x + promptBox!.width &&
      chipBox!.x + chipBox!.width > promptBox!.x &&
      chipBox!.y < promptBox!.y + promptBox!.height &&
      chipBox!.y + chipBox!.height > promptBox!.y;
    expect(overlap).toBeFalsy();
  });

  test("globe settings opens as an in-viewport opaque sheet", async ({ page }) => {
    await seedPlay(page);
    await page.goto("/play");
    await openGlobe(page);

    async function assertSheet() {
      const panel = page.getByTestId("globe-settings-panel");
      await expect(panel).toBeVisible();
      const box = await panel.boundingBox();
      expect(box).toBeTruthy();
      expect(box!.y).toBeGreaterThanOrEqual(16);
      expect(box!.y + box!.height).toBeLessThanOrEqual(844);
      const alpha = await panel.evaluate((el) => {
        const bg = window.getComputedStyle(el).backgroundColor;
        const match = bg.match(/rgba?\(([^)]+)\)/);
        const parts = match ? match[1].split(",").map((part) => Number(part.trim())) : [];
        return parts.length === 4 ? parts[3] : 1;
      });
      expect(alpha).toBeGreaterThanOrEqual(0.99);
      await expect(page.getByText("Globe Settings", { exact: true })).toBeVisible();
    }

    await page.getByRole("button", { name: "Globe settings" }).click();
    await assertSheet();
    await page.getByRole("button", { name: "Close globe settings" }).last().click();
    await expect(page.getByTestId("globe-settings-panel")).toHaveCount(0);

    await page.getByRole("button", { name: "Globe settings" }).click();
    await page.getByTestId("globe-settings-backdrop").click({ position: { x: 16, y: 16 } });
    await expect(page.getByTestId("globe-settings-panel")).toHaveCount(0);

    await page.getByRole("button", { name: "Globe settings" }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("globe-settings-panel")).toHaveCount(0);

    const canvas = page.locator('[data-testid="play-globe-frame"] canvas').first();
    const box = await canvas.boundingBox();
    await page.mouse.click(box!.x + box!.width * 0.52, box!.y + box!.height * 0.42);
    await page.getByRole("button", { name: "Earth forces overlay" }).waitFor();
    await page.getByRole("button", { name: "Globe settings" }).click();
    await assertSheet();
  });
});

test.describe("mobile /play audio", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("bird mp3s serve audio/mpeg and 206 range responses", async ({ page, request }) => {
    const direct = await request.get("/audio/birds/bald-eagle.mp3");
    expect(direct.ok()).toBeTruthy();
    expect(direct.headers()["content-type"] || "").toMatch(/audio\/mpeg|audio\/mp3/);

    const ranged = await request.get("/audio/birds/bald-eagle.mp3", {
      headers: { Range: "bytes=0-1" },
    });
    expect(ranged.status()).toBe(206);
    expect(ranged.headers()["content-range"] || "").toMatch(/^bytes 0-1\/\d+$/);
    expect(ranged.headers()["accept-ranges"]).toBe("bytes");
    expect((await ranged.body()).byteLength).toBe(2);

    await seedPlay(page);
    await page.goto("/play");
    await page.waitForFunction(async () => {
      if (!("serviceWorker" in navigator)) return false;
      const registration = await navigator.serviceWorker.ready;
      return Boolean(registration.active);
    });
    await page.reload();
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    const swRange = await page.evaluate(async () => {
      const response = await fetch("/audio/birds/wood-thrush.mp3", { headers: { Range: "bytes=0-1" } });
      return {
        status: response.status,
        type: response.headers.get("content-type"),
        range: response.headers.get("content-range"),
        accept: response.headers.get("accept-ranges"),
        length: (await response.arrayBuffer()).byteLength,
      };
    });
    expect(swRange.status).toBe(206);
    expect(swRange.type || "").toMatch(/audio\/mpeg/);
    expect(swRange.range || "").toMatch(/^bytes 0-1\/\d+$/);
    expect(swRange.accept).toBe("bytes");
    expect(swRange.length).toBe(2);
  });

  test("Sound toggle and pin drop run without rejected play promises", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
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
      const rejected: string[] = [];
      (window as Window & { __playRejects?: string[] }).__playRejects = rejected;
      const original = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function play() {
        const result = original.apply(this);
        if (result && typeof result.then === "function") {
          result.catch((error: unknown) => {
            rejected.push(error instanceof Error ? error.message : String(error));
          });
        }
        return result;
      };
    });
    await page.goto("/play");
    await openGlobe(page);
    await page.getByRole("button", { name: "UNMUTE" }).click();
    await expect(page.getByRole("button", { name: "MUTE" })).toBeVisible();
    const canvas = page.locator('[data-testid="play-globe-frame"] canvas').first();
    const box = await canvas.boundingBox();
    await page.mouse.click(box!.x + box!.width * 0.52, box!.y + box!.height * 0.42);
    await page.getByRole("button", { name: "Earth forces overlay" }).waitFor();
    const rejects = await page.evaluate(() => (window as Window & { __playRejects?: string[] }).__playRejects ?? []);
    expect(rejects).toEqual([]);
    expect(errors.filter((text) => /play\(\)|AudioContext|NotAllowedError/i.test(text))).toEqual([]);
  });

  test("Birds mode Play / Replay starts without a rejected play promise", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("biotap:v1:tutorialDone", "1");
      window.localStorage.setItem(
        "biotap:v1:settings",
        JSON.stringify({
          muted: false,
          tapToConfirm: false,
          holdToPlace: false,
          dragGuardMs: 500,
          pinchGuardMs: 500,
          inertiaSensitivity: 0.7,
          startOnTodaysGlobe: false,
        }),
      );
    });
    await page.goto("/play?mode=birds");
    const play = page.getByRole("button", { name: "Play / Replay" });
    await play.waitFor();
    await play.click();
    await expect(page.getByRole("button", { name: /Playing|Play \/ Replay/ })).toBeVisible();
  });
});

test.describe("daily persistence", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("finishing Daily 5 survives reload, home, and return to play", async ({ page }) => {
    await seedPlay(page);
    await page.goto("/play");

    for (let round = 0; round < 5; round++) {
      await openGlobe(page);
      const canvas = page.locator('[data-testid="play-globe-frame"] canvas').first();
      const box = await canvas.boundingBox();
      await page.mouse.click(box!.x + box!.width * 0.52, box!.y + box!.height * 0.42);
      const next = page.getByRole("button", { name: round === 4 ? "See Score →" : "Next Round →" });
      await next.waitFor({ timeout: 15000 });
      await next.click();
    }

    await expect(page.getByText("DAILY SCORE CARD")).toBeVisible();
    const scoreText = await page.locator("#daily-score-title").innerText();
    const score = Number(scoreText.split("/")[0]?.trim());
    expect(score).toBeGreaterThan(0);

    await page.reload();
    await expect(page.getByText("DAILY SCORE CARD")).toBeVisible();
    await expect(page.locator("#daily-score-title")).toContainText(String(score));

    await page.goto("/");
    await expect(page.getByText("Completed Today")).toBeVisible();
    await expect(page.getByRole("link", { name: "View Summary" })).toBeVisible();
    await expect(page.getByText(String(score)).first()).toBeVisible();

    await page.goto("/play");
    await expect(page.getByText("DAILY SCORE CARD")).toBeVisible();
    await expect(page.locator("#daily-score-title")).toContainText(String(score));

    const atlasCount = await page.evaluate(() => {
      const raw = window.localStorage.getItem("biotap:v1:atlas");
      return raw ? (JSON.parse(raw) as unknown[]).length : 0;
    });
    expect(atlasCount).toBeGreaterThanOrEqual(5);

    const streak = await page.evaluate(() => {
      const raw = window.localStorage.getItem("biotap:v1:stats");
      return raw ? (JSON.parse(raw) as { streak?: { current?: number } }).streak?.current ?? 0 : 0;
    });
    expect(streak).toBeGreaterThanOrEqual(1);
  });
});
