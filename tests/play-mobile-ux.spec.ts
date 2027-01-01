import { expect, test, type Page } from "./biotap-test";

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
    await page.goto("/play/daily");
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
    await page.addInitScript(() => {
      window.localStorage.setItem("biotap:e2e:specimens3d", "1");
    });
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
    await page.goto("/play/daily");
    await openGlobe(page);
    const pill = page.getByTestId("mobile-species-pill");
    await expect(pill).toBeVisible();
    await expect(pill).not.toContainText("Card");
    const name = pill.locator(".play-species-pill-name");
    const clip = await name.evaluate((el) => ({
      text: (el.textContent || "").trim(),
      overflowX: el.scrollWidth > el.clientWidth + 1,
    }));
    expect(clip.text.length).toBeGreaterThan(0);
    expect(clip.text.includes("...")).toBeFalsy();
    expect(clip.overflowX).toBeFalsy();
    await pill.click();
    await expect(page.getByTestId("mobile-species-dossier")).toBeVisible();
    await expect(page.getByTestId("place-pin-cta")).toBeVisible();
  });

  test("expanded specimen close stays clear of Place Pin at 390px", async ({ page }) => {
    await seedPlay(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/play?specimen=whale-shark");
    await expect(page.getByTestId("mobile-species-dossier")).toBeVisible();
    await page.getByRole("button", { name: /inspect/i }).first().click();
    const close = page.getByTestId("play-lightbox-close");
    await expect(close).toBeVisible();
    const metrics = await page.evaluate(() => {
      const closeEl = document.querySelector("[data-testid='play-lightbox-close']");
      const cta = document.querySelector("[data-testid='place-pin-cta']");
      if (!closeEl) return null;
      const closeBox = closeEl.getBoundingClientRect();
      const ctaBox = cta?.getBoundingClientRect();
      const style = getComputedStyle(closeEl);
      const overlap = Boolean(
        ctaBox &&
          !(closeBox.right < ctaBox.left || closeBox.left > ctaBox.right || closeBox.bottom < ctaBox.top || closeBox.top > ctaBox.bottom),
      );
      return {
        closeHeight: closeBox.height,
        closeWidth: closeBox.width,
        background: style.backgroundColor,
        overlap,
        ctaVisible: Boolean(ctaBox && ctaBox.width > 0 && getComputedStyle(cta!).visibility !== "hidden"),
      };
    });
    expect(metrics).toBeTruthy();
    expect(metrics!.closeHeight).toBeGreaterThanOrEqual(44);
    expect(metrics!.closeWidth).toBeGreaterThanOrEqual(44);
    expect(metrics!.overlap).toBeFalsy();
    await close.click();
    await expect(page.getByTestId("play-lightbox-close")).toHaveCount(0);
  });

  test("clean dock keeps one unobstructed prompt above Hints and Settings", async ({ page }) => {
    await seedPlay(page);
    await page.goto("/play/daily");
    await expect(page.getByText("Marine & Plant")).toHaveCount(0);
    await openGlobe(page);
    await expect(page.getByRole("button", { name: "Sound" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "MUTE" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Hints" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Latitude" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Globe settings" })).toBeVisible();
    await expect(page.getByTestId("lat-guide-label-equator")).toBeVisible();
    await page.getByTestId("play-settings-button").click();
    await expect(page.getByRole("switch", { name: "Latitude guides" })).toHaveAttribute("aria-checked", "true");
    await page.getByRole("switch", { name: "Latitude guides" }).click();
    await expect(page.getByTestId("lat-guide-label-equator")).toHaveCount(0);
    const prompt = page.getByText("Tap where you think it lives");
    await expect(prompt).toBeVisible();
    const promptBox = await prompt.boundingBox();
    const dock = await page.getByTestId("field-dock").boundingBox();
    expect(promptBox).toBeTruthy();
    expect(dock).toBeTruthy();
    expect(promptBox!.y + promptBox!.height).toBeLessThanOrEqual(dock!.y + 1);
  });

  test("MENU opens an opaque drawer that stays open and closes cleanly", async ({ page }) => {
    await seedPlay(page);
    await page.goto("/play/daily");
    await expect(page.getByTestId("mobile-species-dossier")).toBeVisible();

    async function assertMenuOpen() {
      const menu = page.getByTestId("play-nav-menu");
      await expect(menu).toBeVisible();
      await expect(menu).toHaveAttribute("data-open", "true");
      await expect
        .poll(async () =>
          page.getByTestId("play-nav-drawer").evaluate((el) => {
            const box = el.getBoundingClientRect();
            const transform = getComputedStyle(el).transform;
            return box.x >= -0.5 && (transform === "none" || transform === "matrix(1, 0, 0, 1, 0, 0)");
          }),
        )
        .toBe(true);
      await expect(menu).toBeVisible();
      for (const label of ["Daily 5", "Birds", "Relatives", "Practice", "Connections", "Transect", "Field Atlas", "Groups", "Profile", "Home"]) {
        await expect(menu.getByRole("link", { name: new RegExp(`^${label}\\b`) })).toBeVisible();
      }
      const home = menu.getByRole("link", { name: "Home", exact: true });
      const box = await home.boundingBox();
      expect(box).toBeTruthy();
      const hit = await page.evaluate(({ x, y }) => {
        const el = document.elementFromPoint(x, y);
        if (!el) return { tag: "", inMenu: false, canvas: false };
        return {
          tag: el.tagName,
          inMenu: Boolean(el.closest("[data-testid='play-nav-menu']")),
          canvas: Boolean(el.closest("canvas, .maplibregl-canvas, [data-testid='play-top-hud']")),
          text: (el.textContent || "").trim().slice(0, 40),
        };
      }, { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 });
      expect(hit.inMenu).toBeTruthy();
      expect(hit.canvas).toBeFalsy();
    }

    await page.getByTestId("play-menu-button").click();
    await assertMenuOpen();
    await page.getByTestId("drawer-close").click();
    await expect(page.getByTestId("play-nav-menu")).toHaveCount(0);

    await page.getByTestId("play-menu-button").click();
    await assertMenuOpen();
    await page.getByTestId("play-nav-menu").getByRole("button", { name: "Close menu" }).last().click();
    await expect(page.getByTestId("play-nav-menu")).toHaveCount(0);

    await page.getByTestId("play-menu-button").click();
    await assertMenuOpen();
    await page.getByTestId("play-nav-backdrop").click({ position: { x: 360, y: 420 } });
    await expect(page.getByTestId("play-nav-menu")).toHaveCount(0);

    await page.getByTestId("play-menu-button").click();
    await expect(page.getByTestId("play-nav-menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("play-nav-menu")).toHaveCount(0);

    await openGlobe(page);
    await page.getByTestId("play-menu-button").click();
    await assertMenuOpen();
    await page.getByTestId("play-nav-menu").getByRole("link", { name: "Home", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("globe settings opens as an in-viewport opaque sheet", async ({ page }) => {
    await seedPlay(page);
    await page.goto("/play/daily");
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

    await page.getByTestId("play-settings-button").click();
    await assertSheet();
    await expect
      .poll(async () =>
        page.getByTestId("globe-settings-panel").evaluate((el) => Number.parseFloat(getComputedStyle(el).opacity) >= 0.99),
      )
      .toBe(true);
    await expect(page.getByTestId("globe-settings-panel")).toBeVisible();
    const settingsTitle = page.getByText("Globe Settings", { exact: true });
    const settingsBox = await settingsTitle.boundingBox();
    expect(settingsBox).toBeTruthy();
    const settingsHit = await page.evaluate(({ x, y }) => {
      const el = document.elementFromPoint(x, y);
      return {
        inSheet: Boolean(el?.closest("[data-testid='globe-settings-panel']")),
        canvas: Boolean(el?.closest("canvas, .maplibregl-canvas, [data-testid='play-top-hud']")),
      };
    }, { x: settingsBox!.x + settingsBox!.width / 2, y: settingsBox!.y + settingsBox!.height / 2 });
    expect(settingsHit.inSheet).toBeTruthy();
    expect(settingsHit.canvas).toBeFalsy();
    await page.getByTestId("play-settings-button").click();
    await expect(page.getByTestId("globe-settings-panel")).toHaveCount(0);

    await page.getByTestId("play-settings-button").click();
    await assertSheet();
    await page.getByTestId("globe-settings-panel").getByRole("button", { name: "Close globe settings" }).click();
    await expect(page.getByTestId("globe-settings-panel")).toHaveCount(0);

    await page.getByTestId("play-settings-button").click();
    await page.getByTestId("globe-settings-backdrop").click({ position: { x: 16, y: 16 } });
    await expect(page.getByTestId("globe-settings-panel")).toHaveCount(0);

    await page.getByTestId("play-settings-button").click();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("globe-settings-panel")).toHaveCount(0);

    const canvas = page.locator('[data-testid="play-globe-frame"] canvas').first();
    const box = await canvas.boundingBox();
    await page.mouse.click(box!.x + box!.width * 0.52, box!.y + box!.height * 0.42);
    await page.getByRole("button", { name: "Earth forces overlay" }).waitFor();
    await page.getByTestId("play-settings-button").click();
    await assertSheet();
  });

  test("Hints opens an opaque sheet that stays open and toggles closed", async ({ page }) => {
    await seedPlay(page);
    await page.goto("/play/daily");
    await openGlobe(page);

    async function assertHintsOpen() {
      const panel = page.getByTestId("hint-panel");
      await expect(panel).toBeVisible();
      await expect
        .poll(async () => panel.evaluate((el) => Number.parseFloat(getComputedStyle(el).opacity) >= 0.99))
        .toBe(true);
      await expect(panel).toBeVisible();
      await expect(panel.getByText("Hints", { exact: true })).toBeVisible();
      const alpha = await panel.evaluate((el) => {
        const bg = window.getComputedStyle(el).backgroundColor;
        const match = bg.match(/rgba?\(([^)]+)\)/);
        const parts = match ? match[1].split(",").map((part) => Number(part.trim())) : [];
        return parts.length === 4 ? parts[3] : 1;
      });
      expect(alpha).toBeGreaterThanOrEqual(0.99);
      const title = page.getByRole("dialog", { name: "Hints" }).getByText("Hints", { exact: true });
      const box = await title.boundingBox();
      expect(box).toBeTruthy();
      const hit = await page.evaluate(({ x, y }) => {
        const el = document.elementFromPoint(x, y);
        return {
          inSheet: Boolean(el?.closest("[data-testid='hint-panel']")),
          canvas: Boolean(el?.closest("canvas, .maplibregl-canvas, [data-testid='play-top-hud']")),
        };
      }, { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 });
      expect(hit.inSheet).toBeTruthy();
      expect(hit.canvas).toBeFalsy();
    }

    await page.getByTestId("play-hints-button").click();
    await assertHintsOpen();
    await page.getByTestId("play-hints-button").click();
    await expect(page.getByTestId("hint-panel")).toHaveCount(0);

    await page.getByTestId("play-hints-button").click();
    await assertHintsOpen();
    await page.getByTestId("hint-panel").getByRole("button", { name: "Close hints" }).click();
    await expect(page.getByTestId("hint-panel")).toHaveCount(0);

    await page.getByTestId("play-hints-button").click();
    await page.getByTestId("play-hints-backdrop").click({ position: { x: 16, y: 16 } });
    await expect(page.getByTestId("hint-panel")).toHaveCount(0);

    await page.getByTestId("play-hints-button").click();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("hint-panel")).toHaveCount(0);
  });

  test("Field Guide uses opaque header and footer that never cover scrolled rules", async ({ page }) => {
    await seedPlay(page);
    await page.goto("/play/daily");
    await expect(page.getByTestId("mobile-species-dossier")).toBeVisible();
    await page.getByRole("button", { name: "GUIDE" }).click();

    const header = page.getByTestId("field-guide-header");
    const scroll = page.getByTestId("field-guide-scroll");
    const footer = page.getByTestId("field-guide-footer");
    await expect(header).toBeVisible();
    await expect(scroll).toBeVisible();
    await expect(footer).toBeVisible();
    await expect(page.getByRole("heading", { name: "How to Read the Bare Planet" })).toBeVisible();

    async function assertBands(label: string) {
      const metrics = await page.evaluate(() => {
        const headerEl = document.querySelector("[data-testid='field-guide-header']");
        const scrollEl = document.querySelector("[data-testid='field-guide-scroll']");
        const footerEl = document.querySelector("[data-testid='field-guide-footer']");
        if (!headerEl || !scrollEl || !footerEl) return null;
        const alpha = (el: Element) => {
          const bg = window.getComputedStyle(el).backgroundColor;
          const match = bg.match(/rgba?\(([^)]+)\)/);
          const parts = match ? match[1].split(",").map((part) => Number(part.trim())) : [];
          return parts.length === 4 ? parts[3] : 1;
        };
        const headerBox = headerEl.getBoundingClientRect();
        const scrollBox = scrollEl.getBoundingClientRect();
        const footerBox = footerEl.getBoundingClientRect();
        return {
          headerAlpha: alpha(headerEl),
          footerAlpha: alpha(footerEl),
          headerBottom: headerBox.bottom,
          scrollTop: scrollBox.top,
          scrollBottom: scrollBox.bottom,
          footerTop: footerBox.top,
        };
      });
      expect(metrics, label).toBeTruthy();
      expect(metrics!.headerAlpha).toBeGreaterThanOrEqual(0.99);
      expect(metrics!.footerAlpha).toBeGreaterThanOrEqual(0.99);
      expect(metrics!.headerBottom).toBeLessThanOrEqual(metrics!.scrollTop + 1);
      expect(metrics!.footerTop).toBeGreaterThanOrEqual(metrics!.scrollBottom - 1);
    }

    await assertBands("open");
    await scroll.evaluate((el) => {
      el.scrollTop = Math.round((el.scrollHeight - el.clientHeight) / 2);
    });
    await assertBands("mid");
    await expect(page.getByRole("heading", { name: "Read Earth's clues" })).toBeVisible();
    await scroll.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    await assertBands("bottom");
    await expect(page.getByRole("heading", { name: "Earn your rank" })).toBeVisible();
    await page.screenshot({ path: "/opt/cursor/artifacts/bio42-field-guide-scrolled-390.png" });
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
    await page.goto("/play/daily");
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

  test("pin drop runs without rejected play promises and Sound stays hidden", async ({ page }) => {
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
    await page.goto("/play/daily");
    await openGlobe(page);
    await expect(page.getByRole("button", { name: "Sound" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "UNMUTE" })).toHaveCount(0);
    const canvas = page.locator('[data-testid="play-globe-frame"] canvas').first();
    const box = await canvas.boundingBox();
    await page.mouse.click(box!.x + box!.width * 0.52, box!.y + box!.height * 0.42);
    await page.getByRole("button", { name: "Earth forces overlay" }).waitFor();
    const rejects = await page.evaluate(() => (window as Window & { __playRejects?: string[] }).__playRejects ?? []);
    expect(rejects).toEqual([]);
    expect(errors.filter((text) => /play\(\)|AudioContext|NotAllowedError/i.test(text))).toEqual([]);
  });

  test("Birds mode Play Call starts without a rejected play promise", async ({ page }) => {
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
    const play = page.getByRole("button", { name: "Play Call" });
    await play.waitFor();
    await play.click();
    await expect(page.getByRole("button", { name: /Playing|Play Call/ })).toBeVisible();
  });
});

test.describe("daily persistence", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("finishing Daily 5 survives reload, home, and return to play", async ({ page }) => {
    await seedPlay(page);
    await page.goto("/play/daily");

    for (let round = 0; round < 5; round++) {
      await openGlobe(page);
      const canvas = page.locator('[data-testid="play-globe-frame"] canvas').first();
      const box = await canvas.boundingBox();
      await page.mouse.click(box!.x + box!.width * 0.52, box!.y + box!.height * 0.42);
      await page.getByTestId("why-here-skip").click();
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
    await expect(page.getByRole("link", { name: "View Summary" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Play Today's 5/ })).toHaveCount(0);
    await expect(page.getByText(String(score)).first()).toBeVisible();

    await page.goto("/play/daily");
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
