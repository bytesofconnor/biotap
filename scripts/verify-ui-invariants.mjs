import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { setTimeout as delay } from "node:timers/promises";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const PORT = Number(process.env.E2E_PORT ?? 3001);
const BASE = `http://127.0.0.1:${PORT}`;
const SHARD = readShard();
const CONCURRENCY = readConcurrency();
const ROUTES = ["/", "/play", "/play/daily", "/birds", "/connections", "/cousins", "/transect", "/atlas", "/scan", "/why", "/profile", "/groups", "/paths"];
const VIEWPORTS = [
  { name: "phone-360", width: 360, height: 780 },
  { name: "phone-390", width: 390, height: 844 },
  { name: "phone-430", width: 430, height: 932 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "tablet-1024", width: 1024, height: 768 },
  { name: "desktop-1280", width: 1280, height: 800 },
  { name: "desktop-1440", width: 1440, height: 900 },
];

function startServer() {
  const child = spawn("npm", ["run", "start", "--", "-p", String(PORT)], {
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
    env: { ...process.env, PORT: String(PORT) },
  });
  let output = "";
  child.stdout.on("data", (chunk) => {
    output += chunk.toString();
  });
  child.stderr.on("data", (chunk) => {
    output += chunk.toString();
  });
  return { child, getOutput: () => output };
}

async function waitForServer(getOutput) {
  const started = Date.now();
  while (Date.now() - started < 60000) {
    try {
      const response = await fetch(BASE);
      if (response.ok) return;
    } catch {
      // Server is still booting.
    }
    await delay(400);
  }
  throw new Error(`Production server did not start on ${BASE}\n${getOutput()}`);
}

function readShard() {
  const arg = process.argv.find((value) => value.startsWith("--shard="));
  const raw = arg ? arg.slice("--shard=".length) : process.env.E2E_SHARD;
  if (!raw) return { index: 1, total: 1 };
  const match = /^(\d+)\/(\d+)$/.exec(raw);
  if (!match) throw new Error(`Invalid shard "${raw}", expected i/n`);
  const index = Number(match[1]);
  const total = Number(match[2]);
  if (index < 1 || total < 1 || index > total) {
    throw new Error(`Invalid shard ${raw}`);
  }
  return { index, total };
}

function readConcurrency() {
  const raw = process.env.E2E_CONCURRENCY;
  if (raw) {
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 1) {
      throw new Error(`Invalid E2E_CONCURRENCY "${raw}"`);
    }
    return value;
  }
  return 1;
}

// Measured CI seconds from the slowest recent green run, rounded up.
// The desktop specimen-card check took 32s after an earlier sample of 20s.
const TASK_WEIGHTS = {
  "desktop-1024 1024x768 /play popover-overlap": 19,
  "desktop-1280 1280x800 / cursor": 1,
  "desktop-1280 1280x800 / page": 1,
  "desktop-1280 1280x800 /atlas cursor": 1,
  "desktop-1280 1280x800 /atlas page": 1,
  "desktop-1280 1280x800 /birds guess": 1,
  "desktop-1280 1280x800 /birds reveal": 13,
  "desktop-1280 1280x800 /groups cursor": 1,
  "desktop-1280 1280x800 /groups page": 1,
  "desktop-1280 1280x800 /paths page": 1,
  "desktop-1280 1280x800 /play cursor": 8,
  "desktop-1280 1280x800 /play guess": 8,
  "desktop-1280 1280x800 /play popover-overlap": 17,
  "desktop-1280 1280x800 /play reveal": 18,
  "desktop-1280 1280x800 /play specimen-card": 33,
  "desktop-1280 1280x800 /play warmup": 16,
  "desktop-1280 1280x800 /play wave17": 47,
  "desktop-1280 1280x800 /profile cursor": 1,
  "desktop-1280 1280x800 /profile page": 1,
  "desktop-1280 1280x800 daily-scorecard-close": 10,
  "desktop-1280 1280x800 field-guide": 3,
  "desktop-1280 1280x800 footer": 3,
  "desktop-1280 1280x800 wave18": 13,
  "desktop-1280-short 1280x720 field-guide": 2,
  "desktop-1440 1440x900 / page": 1,
  "desktop-1440 1440x900 /atlas page": 1,
  "desktop-1440 1440x900 /birds guess": 1,
  "desktop-1440 1440x900 /birds reveal": 19,
  "desktop-1440 1440x900 /groups page": 1,
  "desktop-1440 1440x900 /paths page": 1,
  "desktop-1440 1440x900 /play guess": 9,
  "desktop-1440 1440x900 /play popover-overlap": 22,
  "desktop-1440 1440x900 /play reveal": 19,
  "desktop-1440 1440x900 /play warmup": 16,
  "desktop-1440 1440x900 /play wave17": 52,
  "desktop-1440 1440x900 /profile page": 1,
  "desktop-1440 1440x900 wave18": 12,
  "desktop-1440 1440x900 wave20": 2,
  "phone-360 360x780 / page": 1,
  "phone-360 360x780 /atlas page": 1,
  "phone-360 360x780 /birds guess": 1,
  "phone-360 360x780 /birds reveal": 21,
  "phone-360 360x780 /groups page": 3,
  "phone-360 360x780 /paths page": 5,
  "phone-360 360x780 /play guess": 1,
  "phone-360 360x780 /play mobile-ux": 39,
  "phone-360 360x780 /play reveal": 20,
  "phone-360 360x780 /play warmup": 1,
  "phone-360 360x780 /profile page": 1,
  "phone-360 360x780 footer": 2,
  "phone-360 360x780 wave20": 12,
  "phone-390 390x844 / cursor": 1,
  "phone-390 390x844 / page": 4,
  "phone-390 390x844 /atlas cursor": 1,
  "phone-390 390x844 /atlas page": 1,
  "phone-390 390x844 /birds guess": 1,
  "phone-390 390x844 /birds reveal": 21,
  "phone-390 390x844 /groups cursor": 1,
  "phone-390 390x844 /groups page": 1,
  "phone-390 390x844 /paths page": 1,
  "phone-390 390x844 /play cursor": 11,
  "phone-390 390x844 /play guess": 11,
  "phone-390 390x844 /play mobile-ux": 39,
  "phone-390 390x844 /play reveal": 19,
  "phone-390 390x844 /play settings-sheet": 42,
  "phone-390 390x844 /play specimen-sheet": 29,
  "phone-390 390x844 /play warmup": 14,
  "phone-390 390x844 /play wave17": 26,
  "phone-390 390x844 /profile cursor": 1,
  "phone-390 390x844 /profile page": 1,
  "phone-390 390x844 daily-scorecard-close": 8,
  "phone-390 390x844 field-guide": 1,
  "phone-390 390x844 footer": 2,
  "phone-390 390x844 wave18": 8,
  "phone-390 390x844 wave20": 11,
  "phone-430 430x932 / page": 1,
  "phone-430 430x932 /atlas page": 1,
  "phone-430 430x932 /birds guess": 1,
  "phone-430 430x932 /birds reveal": 24,
  "phone-430 430x932 /groups page": 4,
  "phone-430 430x932 /paths page": 1,
  "phone-430 430x932 /play guess": 1,
  "phone-430 430x932 /play reveal": 23,
  "phone-430 430x932 /play warmup": 1,
  "phone-430 430x932 /profile page": 1,
  "phone-430 430x932 wave20": 15,
  "tablet-1024 1024x768 / page": 1,
  "tablet-1024 1024x768 /atlas page": 1,
  "tablet-1024 1024x768 /birds guess": 6,
  "tablet-1024 1024x768 /birds reveal": 19,
  "tablet-1024 1024x768 /groups page": 1,
  "tablet-1024 1024x768 /paths page": 1,
  "tablet-1024 1024x768 /play guess": 6,
  "tablet-1024 1024x768 /play reveal": 22,
  "tablet-1024 1024x768 /play warmup": 16,
  "tablet-1024 1024x768 /play wave17": 26,
  "tablet-1024 1024x768 /profile page": 1,
  "tablet-768 768x1024 / page": 3,
  "tablet-768 768x1024 /atlas page": 4,
  "tablet-768 768x1024 /birds guess": 5,
  "tablet-768 768x1024 /birds reveal": 16,
  "tablet-768 768x1024 /groups page": 1,
  "tablet-768 768x1024 /paths page": 1,
  "tablet-768 768x1024 /play guess": 4,
  "tablet-768 768x1024 /play reveal": 17,
  "tablet-768 768x1024 /play warmup": 8,
  "tablet-768 768x1024 /play wave17": 26,
  "tablet-768 768x1024 /profile page": 6,
  "tablet-768 768x1024 footer": 3,
};

function taskWeight(label) {
  return TASK_WEIGHTS[label] ?? 8;
}

function shardTasks(tasks, shard) {
  if (shard.total === 1) return tasks;
  const buckets = Array.from({ length: shard.total }, (_, index) => ({
    id: index + 1,
    weight: 0,
    tasks: [],
  }));
  const ranked = [...tasks].sort((a, b) => taskWeight(b.label) - taskWeight(a.label));
  for (const task of ranked) {
    buckets.sort((a, b) => a.weight - b.weight || a.id - b.id);
    buckets[0].tasks.push(task);
    buckets[0].weight += taskWeight(task.label);
  }
  return buckets.find((bucket) => bucket.id === shard.index).tasks;
}

async function mapPool(items, concurrency, worker) {
  let next = 0;
  async function run() {
    while (next < items.length) {
      const index = next;
      next += 1;
      await worker(items[index], index);
    }
  }
  const workers = Math.min(concurrency, Math.max(1, items.length));
  await Promise.all(Array.from({ length: workers }, () => run()));
}

async function settlePaint(page) {
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
}

async function waitForCanvas(page, selector, timeout = 30000) {
  const canvas = page.locator(selector).first();
  await canvas.waitFor({ state: "visible", timeout });
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const box = await canvas.boundingBox();
    if (box && box.width > 8 && box.height > 8) {
      await settlePaint(page);
      return canvas;
    }
    await delay(50);
  }
  throw new Error(`canvas ${selector} did not reach a usable size`);
}

function isHydrationMessage(text) {
  return /Hydration failed|did not match|hydrating/i.test(text);
}

function isFlakyTileConsole(text) {
  if (/tiles\.maps\.eox\.at|arcgisonline\.com|server\.arcgisonline\.com/i.test(text)) {
    return /CORS policy|Access-Control-Allow-Origin|net::ERR_FAILED|net::ERR_CONNECTION_RESET|Failed to load resource/i.test(text);
  }
  // Chromium often emits the hostless follow-up after a tile fetch drops.
  return /^(?:console\.(?:error|warning):\s*)?Failed to load resource: net::ERR_(?:FAILED|CONNECTION_RESET)$/.test(
    text,
  );
}

function attachErrorCollectors(page, errors) {
  page.on("console", (msg) => {
    const text = msg.text();
    if (isFlakyTileConsole(text)) return;
    if (msg.type() === "error" || isHydrationMessage(text)) {
      errors.push(`console.${msg.type()}: ${text}`);
    }
  });
  page.on("pageerror", (error) => {
    errors.push(`pageerror: ${error.message}`);
  });
}

async function seedStorage(page, { tutorialDone }) {
  await page.addInitScript((done) => {
    if (done) window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    else window.localStorage.removeItem("biotap:v1:tutorialDone");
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
  }, tutorialDone);
}

async function collectLayoutErrors(page, viewport, route, state) {
  const errors = [];
  const layout = await page.evaluate(() => {
    const issues = [];
    if (document.documentElement.scrollWidth > window.innerWidth + 1) {
      issues.push("horizontal overflow");
    }

    const visible = (el) => {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };

    const isPill = (el) => {
      if (el.closest("nav") && (el.tagName === "A" || el.tagName === "BUTTON")) return true;
      if (el.classList.contains("hud-pill-item") || el.classList.contains("btn-ghost") || el.classList.contains("btn-toggle") || el.classList.contains("btn-primary")) {
        return true;
      }
      return el.classList.contains("rounded-full") || window.getComputedStyle(el).borderRadius.includes("999");
    };

    for (const el of document.querySelectorAll("a, button, [role='button'], .hud-pill-item, input, [data-testid='globe-settings-panel']")) {
      if (!visible(el)) continue;
      if (el.scrollWidth > el.clientWidth + 2) {
        const label = (el.getAttribute("aria-label") || el.getAttribute("data-testid") || el.textContent || el.tagName).trim().slice(0, 48);
        issues.push(`clipped control: ${label}`);
      }
      if (isPill(el) && el.getBoundingClientRect().height > 52) {
        const label = (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().slice(0, 48);
        issues.push(`wrapped pill/nav: ${label} height ${Math.round(el.getBoundingClientRect().height)}`);
      }
    }

    for (const bar of document.querySelectorAll('[data-testid="hud-pill-bar"], [data-testid="top-nav-pills"], [data-testid="play-top-nav"]')) {
      if (!visible(bar)) continue;
      const items = [...bar.children].flatMap((child) =>
        child.matches("div") && child.children.length > 0 && !child.classList.contains("hud-pill-item") && !child.classList.contains("relative")
          ? [...child.children]
          : [child],
      ).filter((child) => visible(child) && child.getAttribute("aria-hidden") !== "true");
      const tops = items.map((child) => child.getBoundingClientRect().top).sort((a, b) => a - b);
      const rows = [];
      for (const top of tops) {
        if (!rows.some((row) => Math.abs(row - top) <= 8)) rows.push(top);
      }
      if (rows.length > 1) {
        issues.push(`HUD/nav toolbar wrapped onto ${rows.length} rows`);
      }
    }

    return issues;
  });
  errors.push(...layout);

  if ((route === "/play/daily" || route === "/birds") && viewport.width === 390 && viewport.height === 844 && state !== "reveal") {
    const hud = page.locator('[data-testid="play-top-hud"]');
    if (await hud.count()) {
      const box = await hud.boundingBox();
      if (!box) errors.push("mobile top HUD missing");
      else if (box.y + box.height > viewport.height * 0.28) {
        errors.push(`mobile top HUD covers too much of the globe (bottom ${Math.round(box.y + box.height)} > ${Math.round(viewport.height * 0.28)})`);
      }
    }
  }

  return errors;
}

async function enterMobileGlobe(page, viewport) {
  if (viewport.width >= 768) return;
  const dossier = page.getByTestId("mobile-species-dossier");
  await dossier.waitFor({ timeout: 20000 }).catch(() => undefined);
  const cta = page.getByTestId("place-pin-cta");
  if (await cta.count()) {
    await cta.click();
  }
  await waitForCanvas(page, '[data-testid="play-globe-frame"] canvas');
}

async function revealRound(page) {
  const canvas = await waitForCanvas(page, '[data-testid="play-globe-stage"] canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error("gameplay globe canvas missing");
  await page.mouse.click(box.x + box.width * 0.52, box.y + box.height * 0.42);
  const skipWhyHere = page.getByTestId("why-here-skip");
  if (await skipWhyHere.count()) {
    await skipWhyHere.click();
  }
  await page.getByRole("button", { name: "Earth forces overlay" }).waitFor({ timeout: 15000 });
}

async function inspectScenario(browser, viewport, route, state) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
  });
  const page = await context.newPage();
  const errors = [];
  attachErrorCollectors(page, errors);
  await seedStorage(page, { tutorialDone: state !== "warmup" });
  await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.locator("body").waitFor({ timeout: 15000 });
  await settlePaint(page);

  if (state === "warmup") {
    await page.getByRole("button", { name: "Start warm-up" }).click();
    if (viewport.width >= 1180) {
      await page.getByTestId("field-specimen-card").getByRole("heading", { name: "Galápagos Marine Iguana" }).waitFor({ timeout: 10000 });
    } else {
      await page.getByRole("heading", { level: 1, name: "Galápagos Marine Iguana" }).waitFor({ timeout: 10000 });
    }
  }

  if (route === "/play/daily" || route === "/birds") {
    if (viewport.width < 768) {
      await page.getByTestId("mobile-species-dossier").waitFor({ timeout: 20000 });
      if (state === "reveal") await enterMobileGlobe(page, viewport);
    }
    if (viewport.width >= 768 || state === "reveal") {
      await waitForCanvas(page, '[data-testid="play-globe-stage"] canvas, canvas');
    }
  }

  if (state === "reveal") {
    await revealRound(page);
    await settlePaint(page);
  }

  errors.push(...(await collectLayoutErrors(page, viewport, route, state)));
  await context.close();
  return errors;
}

async function collectCursorErrors(page) {
  return page.evaluate(() => {
    const issues = [];
    const visible = (el) => {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };
    for (const el of document.querySelectorAll("button, a[href]")) {
      if (!visible(el)) continue;
      if (el.matches("button:disabled") || el.getAttribute("aria-disabled") === "true") continue;
      const cursor = window.getComputedStyle(el).cursor;
      if (cursor !== "pointer") {
        const label = (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().slice(0, 48);
        issues.push(`cursor ${cursor} on ${el.tagName.toLowerCase()} ${label}`);
      }
    }
    return issues;
  });
}

async function inspectCursor(browser, viewport, route) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
  const page = await context.newPage();
  const errors = [];
  attachErrorCollectors(page, errors);
  await seedStorage(page, { tutorialDone: true });
  await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.locator("body").waitFor({ timeout: 15000 });
  await settlePaint(page);
  if (route === "/play/daily") {
    if (viewport.width < 768) await enterMobileGlobe(page, viewport);
    await waitForCanvas(page, '[data-testid="play-globe-stage"] canvas, canvas');
  }
  errors.push(...(await collectCursorErrors(page)));
  if (documentHasOverflow(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1))) {
    errors.push("horizontal overflow");
  }
  await context.close();
  return errors;
}

function documentHasOverflow(overflow) {
  return overflow;
}

async function inspectFieldGuide(browser, viewport) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
  const page = await context.newPage();
  const errors = [];
  attachErrorCollectors(page, errors);
  await seedStorage(page, { tutorialDone: true });
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.getByRole("button", { name: "Field Guide" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor({ timeout: 10000 });
  const box = await dialog.boundingBox();
  if (!box) errors.push("field guide dialog missing");
  else {
    if (box.y < 0) errors.push(`field guide top ${Math.round(box.y)} < 0`);
    if (box.y + box.height > viewport.height + 1) {
      errors.push(`field guide bottom ${Math.round(box.y + box.height)} > ${viewport.height}`);
    }
  }
  const close = page.getByRole("button", { name: "Close" });
  const cta = page.getByRole("link", { name: "Play Today's 5" }).last();
  if (!(await close.isVisible())) errors.push("field guide close button not visible");
  if (!(await cta.isVisible())) errors.push("field guide primary CTA not visible");
  try {
    await close.click({ trial: true });
    await cta.click({ trial: true });
  } catch (error) {
    errors.push(`field guide control not clickable: ${error.message}`);
  }
  await context.close();
  return errors;
}

async function inspectSpecimenCard(browser, viewport) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
  const page = await context.newPage();
  const errors = [];
  attachErrorCollectors(page, errors);
  await seedStorage(page, { tutorialDone: true });
  await page.goto(`${BASE}/play/daily`, { waitUntil: "domcontentloaded", timeout: 30000 });
  const card = page.locator('[data-testid="field-specimen-card"]');
  await card.waitFor({ timeout: 20000 });
  if (!(await card.isVisible())) errors.push("desktop specimen card not visible");
  const dock = page.locator('[data-testid="field-specimen-dock"]');
  const box = await dock.boundingBox();
  if (!box) errors.push("desktop specimen dock missing");
  else {
    if (box.x < 0) errors.push(`specimen card left ${Math.round(box.x)} < 0`);
    if (box.y < 0) errors.push(`specimen card top ${Math.round(box.y)} < 0`);
    if (box.x + box.width > viewport.width + 1) {
      errors.push(`specimen card right ${Math.round(box.x + box.width)} > ${viewport.width}`);
    }
    if (box.y + box.height > viewport.height + 1) {
      errors.push(`specimen card bottom ${Math.round(box.y + box.height)} > ${viewport.height}`);
    }
    if (box.x > 8) errors.push("specimen panel is not docked on the left");
    if (Math.abs(box.width - 340) > 8) errors.push(`specimen panel width ${Math.round(box.width)} is not 340`);
    const stage = await page.locator('[data-testid="play-globe-stage"]').boundingBox();
    if (stage && box.x + box.width > stage.x + 2) {
      errors.push("specimen panel overlaps the globe stage");
    }
  }
  const image = card.locator("img").first();
  try {
    await image.waitFor({ timeout: 15000 });
    await page.waitForFunction(
      () => {
        const img = document.querySelector('[data-testid="field-specimen-card"] img');
        return Boolean(img && img.complete && img.naturalWidth > 0);
      },
      null,
      { timeout: 20000 },
    );
    const photo = await image.evaluate((img) => ({
      naturalWidth: img.naturalWidth,
      complete: img.complete,
      src: img.currentSrc || img.src,
    }));
    if (!(photo.complete && photo.naturalWidth > 0)) {
      errors.push(`specimen photo naturalWidth ${photo.naturalWidth} complete=${photo.complete} src=${photo.src}`);
    }
  } catch (error) {
    const photo = await image
      .evaluate((img) => ({
        naturalWidth: img.naturalWidth,
        complete: img.complete,
        src: img.currentSrc || img.src,
      }))
      .catch(() => null);
    errors.push(
      photo
        ? `specimen photo did not finish loading: naturalWidth ${photo.naturalWidth} complete=${photo.complete} src=${photo.src}`
        : `specimen photo missing: ${error.message}`,
    );
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (overflow) errors.push("desktop specimen card horizontal overflow");
  await card.getByRole("button", { name: /inspect.*(photo|field plate)/i }).click();
  const lightbox = page.getByRole("dialog");
  await lightbox.waitFor({ timeout: 10000 });
  if (!(await lightbox.isVisible())) errors.push("specimen lightbox did not open");
  await page.getByRole("button", { name: "Close" }).click();
  await lightbox.waitFor({ state: "hidden", timeout: 10000 });
  if (await page.getByRole("dialog").count()) errors.push("specimen lightbox did not close");
  await context.close();
  return errors;
}

async function inspectSpecimenSheet(browser, viewport) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
  const page = await context.newPage();
  const errors = [];
  attachErrorCollectors(page, errors);
  await seedStorage(page, { tutorialDone: true });
  await page.goto(`${BASE}/play?specimen=snow-leopard`, { waitUntil: "domcontentloaded", timeout: 30000 });
  const stage = page.locator('[data-testid="mobile-species-dossier"]');
  await stage.waitFor({ timeout: 20000 });
  if (!(await stage.isVisible())) errors.push("mobile species dossier not visible by default");
  if (await page.getByText("Inspect", { exact: true }).count()) errors.push("mobile still requires Inspect to see the specimen");
  const box = await stage.boundingBox();
  if (!box) errors.push("mobile species dossier missing");
  else {
    if (box.x < 0) errors.push(`specimen dossier left ${Math.round(box.x)} < 0`);
    if (box.y < 0) errors.push(`specimen dossier top ${Math.round(box.y)} < 0`);
    if (box.x + box.width > viewport.width + 1) {
      errors.push(`specimen dossier right ${Math.round(box.x + box.width)} > ${viewport.width}`);
    }
    if (box.height < viewport.height * 0.85) {
      errors.push(`specimen dossier height ${Math.round(box.height)} is not full-screen`);
    }
  }
  if (await page.locator('[data-testid="play-globe-frame"]').isVisible().catch(() => false)) {
    errors.push("globe is still peeking under the species dossier");
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (overflow) errors.push("mobile specimen dossier horizontal overflow");
  const media = await page.locator('[data-testid="specimen-media-slot"]').boundingBox();
  const host = await page.locator('[data-testid="specimen-3d-host"]').boundingBox();
  if (media && media.height < 240) {
    errors.push(`mobile specimen media height ${Math.round(media.height)} is smaller than the dossier turntable`);
  }
  if (media && host && host.y + host.height > media.y + media.height + 1) {
    errors.push("mobile 3D host overflows the specimen media slot");
  }
  const clueClip = await page.locator('[data-testid="specimen-clue"]').evaluate((el) => ({
    text: el.textContent || "",
    overflowX: el.scrollWidth > el.clientWidth + 1,
    truncated: (el.textContent || "").includes("..."),
  }));
  if (clueClip.overflowX || clueClip.truncated) errors.push(`specimen clue truncated: ${clueClip.text}`);
  await page.getByTestId("place-pin-cta").click();
  await page.locator('[data-testid="play-globe-frame"] canvas').first().waitFor({ timeout: 30000 });
  const globe = await page.locator('[data-testid="play-globe-frame"]').boundingBox();
  const dock = await page.locator('[data-testid="field-dock"]').boundingBox();
  const attrib = await page.locator(".globe-attrib").boundingBox();
  if (!globe || globe.height < viewport.height * 0.75) {
    errors.push(`globe height ${globe ? Math.round(globe.height) : "missing"} < 75% viewport`);
  }
  if (globe && dock && globe.y + globe.height > dock.y + 1) {
    errors.push("globe frame overlaps the field dock");
  }
  if (dock && attrib && attrib.y + attrib.height > dock.y + 1) {
    errors.push("globe attribution overlaps the field dock");
  }
  await page.getByTestId("mobile-species-pill").click();
  await stage.waitFor({ timeout: 5000 }).catch(() => errors.push("species pill did not restore the dossier"));
  await context.close();
  return errors;
}

async function inspectMobilePlayUx(browser, viewport) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
  const page = await context.newPage();
  const errors = [];
  attachErrorCollectors(page, errors);
  await seedStorage(page, { tutorialDone: true });
  await page.addInitScript(() => {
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

  async function assertDossierThenGlobe(label) {
    const stage = page.locator('[data-testid="mobile-species-dossier"]');
    await stage.waitFor({ timeout: 20000 });
    const clue = page.locator('[data-testid="specimen-clue"]');
    if (!(await clue.count())) errors.push(`${label}: specimen clue missing`);
    else {
      const clip = await clue.evaluate((el) => ({
        text: (el.textContent || "").trim(),
        overflowX: el.scrollWidth > el.clientWidth + 1,
      }));
      if (!clip.text) errors.push(`${label}: specimen clue empty`);
      if (clip.overflowX || clip.text.includes("...")) errors.push(`${label}: specimen clue truncated (${clip.text})`);
    }
    if (await page.locator('[data-testid="play-globe-frame"]').isVisible().catch(() => false)) {
      errors.push(`${label}: globe peeking under the species dossier`);
    }
    await page.getByTestId("place-pin-cta").click();
    await waitForCanvas(page, '[data-testid="play-globe-frame"] canvas');
    const frame = await page.locator('[data-testid="play-globe-frame"]').boundingBox();
    const dock = await page.locator('[data-testid="field-dock"]').boundingBox();
    const canvas = await page.locator('[data-testid="play-globe-frame"] canvas').boundingBox();
    if (!frame) errors.push(`${label}: globe frame missing`);
    else {
      if (frame.height < viewport.height * 0.75) {
        errors.push(`${label}: globe frame height ${Math.round(frame.height)} is squished`);
      }
      if (dock && frame.y + frame.height > dock.y + 1) {
        errors.push(`${label}: globe frame overlaps the bottom dock`);
      }
    }
    if (frame && canvas && (canvas.y < frame.y - 1 || canvas.y + canvas.height > frame.y + frame.height + 1)) {
      errors.push(`${label}: globe canvas is clipped by its frame`);
    }
  }

  await page.goto(`${BASE}/play/daily`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await assertDossierThenGlobe("/play photo");

  await page.goto(`${BASE}/play?specimen=snow-leopard`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await assertDossierThenGlobe("/play 3D");
  await page.getByTestId("mobile-species-pill").click();
  const media = await page.locator('[data-testid="specimen-media-slot"]').boundingBox();
  if (media && media.height < 240) {
    errors.push(`3D media height ${Math.round(media.height)} is smaller than the dossier turntable`);
  }
  await page.getByTestId("place-pin-cta").click();
  await page.locator('[data-testid="mobile-species-pill"]').waitFor({ timeout: 5000 }).catch(() => {
    errors.push("species pill missing after returning to the globe");
  });

  await context.close();
  return errors;
}

async function inspectDailyScorecardClose(browser, viewport) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    isMobile: viewport.width < 768,
    hasTouch: viewport.width < 768,
  });
  const page = await context.newPage();
  const errors = [];
  attachErrorCollectors(page, errors);
  await seedStorage(page, { tutorialDone: true });
  await page.addInitScript(() => {
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const speciesIds = [
      "snow-leopard",
      "california-condor",
      "hoatzin",
      "keel-billed-toucan",
      "andean-cock-of-the-rock",
    ];
    window.localStorage.setItem(
      "biotap:v1:runs",
      JSON.stringify([
        {
          id: "daily-done",
          date,
          mode: "daily",
          puzzleNumber: 1,
          guesses: speciesIds.map((speciesId, index) => ({
            speciesId,
            tap: { lng: 0, lat: 0 },
            usedPhotoHint: false,
            distanceKm: 100,
            insideRange: false,
            tappedRealm: null,
            baseScore: 80,
            multiplier: index + 1,
            points: 80,
            percent: 80,
          })),
          totalScore: 640,
          maxScore: 1000,
          perfects: 0,
          completedAt: new Date().toISOString(),
        },
      ]),
    );
  });
  try {
    await page.goto(`${BASE}/play/daily`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.getByText("DAILY SCORE CARD").waitFor({ timeout: 15000 });
    const close = page.getByRole("button", { name: "Close Daily Score Card" });
    await close.waitFor({ timeout: 10000 });
    const box = await close.boundingBox();
    if (!box || box.y < 0 || box.y + box.height > viewport.height + 1) {
      errors.push(`close button outside viewport: ${JSON.stringify(box)}`);
    }
    if (viewport.width < 768) await close.tap();
    else await close.click();
    await page.getByTestId("completed-run-bar").waitFor({ timeout: 10000 });
    if (await page.getByText("DAILY SCORE CARD").isVisible().catch(() => false)) {
      errors.push("Daily scorecard reopened after close");
    }
    if (!page.url().includes("/play/daily")) {
      errors.push(`expected to stay on /play/daily after close, got ${page.url()}`);
    }
    if (!(await page.getByTestId("completed-run-bar").isVisible().catch(() => false))) {
      errors.push("completed run bar missing after closing scorecard");
    }
  } catch (error) {
    errors.push(error instanceof Error ? error.message : String(error));
  } finally {
    await context.close();
  }
  return errors;
}

async function inspectMobileSettingsSheet(browser, viewport) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
  const page = await context.newPage();
  const errors = [];
  attachErrorCollectors(page, errors);
  await seedStorage(page, { tutorialDone: true });
  await page.goto(`${BASE}/play/daily`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await enterMobileGlobe(page, viewport);
  await page.locator('[data-testid="play-globe-frame"] canvas').first().waitFor({ state: "visible", timeout: 30000 });

  async function assertSheet(label) {
    const panel = page.locator('[data-testid="globe-settings-panel"]');
    await panel.waitFor({ timeout: 10000 });
    const box = await panel.boundingBox();
    if (!box) {
      errors.push(`${label}: settings sheet missing`);
      return;
    }
    if (box.y < 16) errors.push(`${label}: settings sheet top ${Math.round(box.y)} < 16`);
    if (box.y + box.height > viewport.height + 1) {
      errors.push(`${label}: settings sheet bottom ${Math.round(box.y + box.height)} > ${viewport.height}`);
    }
    const surface = await panel.evaluate((el) => {
      const style = window.getComputedStyle(el);
      const bg = style.backgroundColor;
      const match = bg.match(/rgba?\(([^)]+)\)/);
      const parts = match ? match[1].split(",").map((part) => Number(part.trim())) : [];
      return { bg, alpha: parts.length === 4 ? parts[3] : 1, overflowY: style.overflowY };
    });
    if (surface.alpha < 0.99) errors.push(`${label}: settings sheet is translucent (${surface.bg})`);
    const title = page.getByText("Globe Settings", { exact: true });
    if (!(await title.isVisible())) errors.push(`${label}: Globe Settings title clipped or hidden`);
  }

  await page.getByRole("button", { name: "Globe settings" }).click();
  await assertSheet("guess");
  await page.getByRole("button", { name: "Close globe settings" }).last().click();
  await page.locator('[data-testid="globe-settings-panel"]').waitFor({ state: "hidden", timeout: 5000 }).catch(() => {
    errors.push("× did not close globe settings");
  });

  await page.getByRole("button", { name: "Globe settings" }).click();
  await page.getByTestId("globe-settings-backdrop").click({ position: { x: 20, y: 20 } });
  await page.locator('[data-testid="globe-settings-panel"]').waitFor({ state: "hidden", timeout: 5000 }).catch(() => {
    errors.push("backdrop did not close globe settings");
  });

  await page.getByRole("button", { name: "Globe settings" }).click();
  await page.keyboard.press("Escape");
  await page.locator('[data-testid="globe-settings-panel"]').waitFor({ state: "hidden", timeout: 5000 }).catch(() => {
    errors.push("Escape did not close globe settings");
  });

  await revealRound(page);
  await page.getByRole("button", { name: "Globe settings" }).click();
  await assertSheet("reveal");
  await page.keyboard.press("Escape");

  await context.close();
  return errors;
}

async function inspectWave17(browser, viewport) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
  const page = await context.newPage();
  const errors = [];
  attachErrorCollectors(page, errors);
  await seedStorage(page, { tutorialDone: true });
  await page.goto(`${BASE}/play/daily`, { waitUntil: "domcontentloaded", timeout: 30000 });
  if (viewport.width < 768) {
    await page.getByTestId("mobile-species-dossier").waitFor({ timeout: 20000 });
  } else {
    await waitForCanvas(page, '[data-testid="play-globe-stage"] canvas, canvas');
  }
  await settlePaint(page);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (overflow) errors.push("horizontal overflow");

  if (viewport.width < 768) {
    const stage = page.locator('[data-testid="mobile-species-dossier"]');
    if (!(await stage.isVisible())) errors.push("mobile species dossier missing before guess");
    if (await page.locator('[data-testid="play-globe-frame"]').isVisible().catch(() => false)) {
      errors.push("mobile globe peeking under the species dossier");
    }
    await enterMobileGlobe(page, viewport);
    await page.locator('[data-testid="play-globe-stage"] canvas, canvas').first().waitFor({ timeout: 30000 });
  }

  if (viewport.width >= 1180) {
    const panel = page.locator('[data-testid="field-specimen-dock"]');
    await panel.waitFor({ timeout: 15000 });
    await page.getByTestId("specimen-panel-toggle").click();
    await panel.waitFor({ state: "hidden", timeout: 5000 }).catch(() => errors.push("Focus Globe did not collapse specimen panel"));
    const stage = await page.locator('[data-testid="play-globe-stage"]').boundingBox();
    if (!stage || stage.width < viewport.width - 4) errors.push("globe stage did not expand after Focus Globe");
    await page.getByTestId("specimen-panel-toggle").click();
    await panel.waitFor({ timeout: 5000 }).catch(() => errors.push("Split View did not restore specimen panel"));
  }

  await page.getByRole("button", { name: "Globe settings" }).click();
  const settings = page.locator('[data-testid="globe-settings-panel"]');
  await settings.waitFor({ timeout: 10000 });
  const settingsBox = await settings.boundingBox();
  if (!settingsBox) errors.push("globe settings panel missing");
  else if (settingsBox.x < 0 || settingsBox.y < 0 || settingsBox.x + settingsBox.width > viewport.width + 1 || settingsBox.y + settingsBox.height > viewport.height + 1) {
    errors.push("globe settings panel outside viewport");
  }
  const settingsOverflow = await page.evaluate(() => {
    const panel = document.querySelector('[data-testid="globe-settings-panel"]');
    if (!panel) return ["settings panel missing"];
    const issues = [];
    if (panel.scrollWidth > panel.clientWidth + 1) issues.push("settings panel overflow");
    for (const el of panel.querySelectorAll("input, button, label")) {
      if (el.scrollWidth > el.clientWidth + 2) issues.push(`settings control overflow: ${(el.getAttribute("aria-label") || el.textContent || el.tagName).trim().slice(0, 40)}`);
    }
    return issues;
  });
  errors.push(...settingsOverflow);
  await page.keyboard.press("Escape");

  await revealRound(page);
  const forces = page.getByRole("button", { name: "Earth forces overlay" });
  if ((await forces.getAttribute("aria-pressed")) !== "true") await forces.click();
  if (viewport.width < 768) {
    const toggle = page.getByTestId("field-note-toggle");
    if (await toggle.count()) await toggle.click();
  }
  const callout = page.locator('[data-testid="earth-force-callout"]');
  await callout.waitFor({ timeout: 10000 }).catch(() => errors.push("earth force callout missing on reveal"));

  const boxes = await page.evaluate(() => {
    const pick = (selector) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return null;
      const rect = el.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return null;
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    };
    return {
      hud: pick('[data-testid="play-top-hud"]'),
      panel: pick('[data-testid="field-specimen-dock"]'),
      dock: pick('[data-testid="field-dock"], .field-note-sheet.is-peek'),
      callout: pick('[data-testid="earth-force-callout"]'),
      settings: pick('[data-testid="globe-settings-panel"]'),
    };
  });
  const pairs = [
    ["hud", "panel"],
    ["hud", "dock"],
    ["hud", "callout"],
    ["panel", "dock"],
    ["panel", "callout"],
  ];
  for (const [a, b] of pairs) {
    if (boxes[a] && boxes[b] && rectsIntersect(boxes[a], boxes[b])) {
      errors.push(`${a} overlaps ${b}`);
    }
  }
  await context.close();
  return errors;
}

function rectsIntersect(a, b) {
  return !(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y);
}

async function inspectPlayPopovers(browser, viewport) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
  const page = await context.newPage();
  const errors = [];
  attachErrorCollectors(page, errors);
  await seedStorage(page, { tutorialDone: true });
  await page.goto(`${BASE}/play/daily`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await enterMobileGlobe(page, viewport);
  const card = page.locator('[data-testid="field-specimen-dock"]');
  const cardVisible = viewport.width >= 1180;
  if (cardVisible) await card.waitFor({ timeout: 20000 });
  const cardBox = cardVisible ? await card.boundingBox() : null;
  const pills = await page.locator('[data-testid="hud-pill-bar"]').boundingBox();
  if (cardVisible && !cardBox) errors.push("specimen card missing");
  if (!pills) errors.push("HUD pill bar missing");
  if (cardBox && pills && rectsIntersect(cardBox, pills)) {
    errors.push("specimen panel overlaps HUD pills");
  }

  await page.getByRole("button", { name: "Globe settings" }).click();
  const settings = page.locator('[data-testid="globe-settings-panel"]');
  await settings.waitFor({ timeout: 10000 });
  const settingsBox = await settings.boundingBox();
  if (!settingsBox) errors.push("globe settings panel missing");
  else {
    if (settingsBox.x < 0 || settingsBox.y < 0 || settingsBox.x + settingsBox.width > viewport.width + 1 || settingsBox.y + settingsBox.height > viewport.height + 1) {
      errors.push("globe settings panel outside viewport");
    }
    if (cardBox && rectsIntersect(settingsBox, cardBox)) errors.push("globe settings panel intersects Field Specimen Card");
    const overflow = await settings.evaluate((panel) => {
      const slider = panel.querySelector('input[type="range"]');
      return {
        panel: panel.scrollWidth > panel.clientWidth + 1,
        slider: slider ? slider.scrollWidth > slider.clientWidth + 1 : true,
      };
    });
    if (overflow.panel) errors.push("globe settings panel horizontal overflow");
    if (overflow.slider) errors.push("globe settings slider overflow");
    if (cardVisible) {
      const occluded = await page.evaluate(() => {
        const panel = document.querySelector('[data-testid="globe-settings-panel"]');
        const dock = document.querySelector('[data-testid="field-specimen-dock"]');
        if (!panel || !dock) return true;
        const rect = panel.getBoundingClientRect();
        const sample = document.elementFromPoint(rect.left + rect.width / 2, rect.top + Math.min(24, rect.height / 2));
        return !sample || (!panel.contains(sample) && dock.contains(sample));
      });
      if (occluded) errors.push("globe settings panel is occluded by the Field Specimen Card");
    }
  }
  await page.keyboard.press("Escape");
  await settings.waitFor({ state: "hidden", timeout: 5000 }).catch(() => errors.push("Escape did not close globe settings"));

  await page.getByRole("button", { name: "Hints" }).click();
  const hint = page.locator('[data-testid="hint-panel"]');
  await hint.waitFor({ timeout: 10000 });
  const hintBox = await hint.boundingBox();
  const cardBoxAfter = cardVisible ? await card.boundingBox() : null;
  if (!hintBox) errors.push("hint panel missing");
  else {
    if (hintBox.x < 0 || hintBox.y < 0 || hintBox.x + hintBox.width > viewport.width + 1 || hintBox.y + hintBox.height > viewport.height + 1) {
      errors.push("hint panel outside viewport");
    }
    if (cardBoxAfter && rectsIntersect(hintBox, cardBoxAfter)) errors.push("hint panel intersects Field Specimen Card");
    if (cardVisible) {
      const hintOccluded = await page.evaluate(() => {
        const panel = document.querySelector('[data-testid="hint-panel"]');
        const dock = document.querySelector('[data-testid="field-specimen-dock"]');
        if (!panel || !dock) return true;
        const rect = panel.getBoundingClientRect();
        const sample = document.elementFromPoint(rect.left + Math.min(24, rect.width / 2), rect.top + Math.min(24, rect.height / 2));
        return !sample || (!panel.contains(sample) && dock.contains(sample));
      });
      if (hintOccluded) errors.push("hint panel is occluded by the Field Specimen Card");
    }
  }
  await context.close();
  return errors;
}

async function inspectWave18(browser, viewport) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
  const page = await context.newPage();
  const errors = [];
  attachErrorCollectors(page, errors);
  await seedStorage(page, { tutorialDone: true });

  await page.goto(`${BASE}/atlas`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.getByRole("heading", { name: "Field Atlas" }).waitFor({ timeout: 15000 });
  await page.getByText("No discoveries here yet.").waitFor({ timeout: 15000 });
  const atlasTitle = await page.title();
  if (atlasTitle !== "Field Atlas · BioTap") errors.push(`/atlas title ${atlasTitle}`);
  const emptyCta = page.getByRole("link", { name: "Play Today's 5 →" });
  if (!(await emptyCta.count())) errors.push("/atlas empty state missing Play Today's 5 CTA");
  else if ((await emptyCta.first().getAttribute("href")) !== "/play/daily") errors.push("/atlas empty CTA does not link to /play/daily");
  const undiscovered = page.getByText("Keep exploring to reveal this range").first();
  await undiscovered.waitFor({ timeout: 10000 }).catch(() => {});
  if (await undiscovered.count()) {
    const contrast = await undiscovered.evaluate((el) => {
      const row = el.closest("div.mb-2");
      const opacity = row ? window.getComputedStyle(row).opacity : "1";
      const color = window.getComputedStyle(el).color;
      return { opacity, color };
    });
    if (Number(contrast.opacity) < 0.99) errors.push(`/atlas undiscovered row opacity ${contrast.opacity}`);
    if (contrast.color !== "rgb(143, 166, 150)") errors.push(`/atlas helper color ${contrast.color}`);
  } else {
    errors.push("/atlas undiscovered helper text missing");
  }
  if (viewport.width <= 430) {
    const chips = page.locator('[role="group"] button');
    const count = await chips.count();
    for (let i = 0; i < count; i += 1) {
      const box = await chips.nth(i).boundingBox();
      if (box && box.height < 44) errors.push(`/atlas chip ${i} height ${Math.round(box.height)} < 44`);
    }
  }
  await page.getByRole("group", { name: "Filter by biogeographic realm" }).getByRole("button", { name: "Antarctic" }).click();
  await page.getByRole("group", { name: "Filter by taxon" }).getByRole("button", { name: "Reptiles & Amphibians" }).click();
  await page.getByText("No species match these filters.").waitFor({ timeout: 10000 });
  const clear = page.getByRole("button", { name: "Clear filters" });
  if (!(await clear.count())) errors.push("/atlas no-match state missing Clear filters");
  else {
    await clear.click();
    if (await page.getByText("No species match these filters.").count()) errors.push("/atlas Clear filters did not restore the list");
  }

  await page.goto(`${BASE}/groups`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.getByRole("heading", { name: "Groups", exact: true }).waitFor({ timeout: 15000 });
  const groupsTitle = await page.title();
  if (groupsTitle !== "Groups · BioTap") errors.push(`/groups title ${groupsTitle}`);
  if (!(await page.getByText("Groups are saved on this device for now.").count())) {
    errors.push("/groups missing player-facing save copy");
  }
  if (await page.getByText(/NEXT_PUBLIC_CONVEX_URL|Local preview mode|Live Convex sync/).count()) {
    errors.push("/groups still shows developer copy");
  }
  for (const label of ["Group name", "Invite code"]) {
    const input = page.getByLabel(label);
    const box = await input.boundingBox();
    if (!box || box.height < 44) errors.push(`/groups ${label} height ${box ? Math.round(box.height) : "missing"} < 44`);
    const border = await input.evaluate((el) => window.getComputedStyle(el).borderTopColor);
    if (border !== "rgb(89, 112, 99)") errors.push(`/groups ${label} border ${border}`);
  }

  await page.goto(`${BASE}/stats`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForURL((url) => url.pathname === "/profile", { timeout: 15000 });
  await page.getByText("Career rank progress").waitFor({ timeout: 15000 });
  const statsTitle = await page.title();
  if (statsTitle !== "Naturalist Profile · BioTap") errors.push(`/profile title ${statsTitle}`);
  if (!(await page.getByText("No plays yet").count())) errors.push("/profile missing No plays yet");
  if (await page.getByText("avg —").count()) errors.push("/profile still shows avg —");
  if (!(await page.getByRole("link", { name: "Play Today's 5" }).count())) errors.push("/profile missing Play Today's 5");

  await page.goto(`${BASE}/archive`, { waitUntil: "domcontentloaded", timeout: 30000 });
  const archiveTitle = await page.title();
  if (archiveTitle !== "Archive · BioTap") errors.push(`/archive title ${archiveTitle}`);

  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 30000 });
  if (!(await page.getByRole("link", { name: /Play Today's 5/ }).count())) errors.push("home missing Play Today's 5");
  const footerBirds = page.locator("footer").getByRole("link", { name: "Birds", exact: true });
  const footerAtlas = page.locator("footer").getByRole("link", { name: "Atlas", exact: true });
  const footerProfile = page.locator("footer").getByRole("link", { name: "Profile", exact: true });
  if (!(await footerBirds.count()) || !(await footerAtlas.count()) || !(await footerProfile.count())) {
    errors.push("footer destination labels do not match nav");
  }
  for (const link of await page.locator("footer a").all()) {
    const box = await link.boundingBox();
    if (box && box.height < 44) errors.push(`footer link height ${Math.round(box.height)} < 44`);
  }

  if (viewport.width < 768) {
    await page.getByRole("button", { name: "Open menu" }).click();
    if (!(await page.locator("#mobile-primary-nav").count())) errors.push("mobile menu did not open");
    await page.keyboard.press("Escape");
    if (await page.locator("#mobile-primary-nav").count()) errors.push("Escape did not close the mobile menu");
    const focused = await page.evaluate(() => document.activeElement?.getAttribute("aria-label"));
    if (focused !== "Open menu") errors.push(`Escape did not restore menu focus (${focused})`);
  }

  await context.close();
  return errors;
}

function boxesOverlap(a, b) {
  return !(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y);
}

async function inspectWave20(browser, viewport) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
  const page = await context.newPage();
  const errors = [];
  attachErrorCollectors(page, errors);
  await seedStorage(page, { tutorialDone: true });

  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 30000 });
  const play = page.getByTestId("header-play");
  const playBox = await play.boundingBox();
  if (!playBox) errors.push("header Play missing");
  else if (viewport.width < 768 && (playBox.height < 44 || playBox.width < 44)) {
    errors.push(`mobile Play target ${Math.round(playBox.width)}x${Math.round(playBox.height)} < 44`);
  }
  if (viewport.width < 768) {
    const menu = page.getByRole("button", { name: "Open menu" });
    const menuBox = await menu.boundingBox();
    if (!menuBox) errors.push("hamburger missing");
    else {
      if (menuBox.width < 40 || menuBox.height < 40) errors.push(`hamburger ${Math.round(menuBox.width)}x${Math.round(menuBox.height)} < 40`);
      if (await menu.textContent() && /menu/i.test((await menu.textContent()) ?? "")) {
        errors.push("hamburger still shows Menu text");
      }
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (overflow) errors.push("home header horizontal overflow");
  }

  await page.goto(`${BASE}/profile`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.getByText("Career rank progress").waitFor({ timeout: 15000 });
  if (!(await page.getByText("No plays yet").count())) errors.push("empty /profile missing No plays yet");
  if (!(await page.getByRole("button", { name: "Copy Summary" }).count())) {
    errors.push("/profile missing Copy Summary");
  }

  await page.goto(`${BASE}/atlas?species=snow-leopard`, { waitUntil: "domcontentloaded", timeout: 30000 });
  const close = page.getByTestId("atlas-species-close");
  await close.waitFor({ timeout: 15000 });
  const closeBox = await close.boundingBox();
  if (!closeBox) errors.push("atlas close missing");
  else if (closeBox.height > 48) errors.push(`atlas close height ${Math.round(closeBox.height)} > 48`);
  await close.click();

  if (viewport.width <= 430) {
    await page.goto(`${BASE}/atlas`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.locator("canvas").first().waitFor({ timeout: 30000 });
    await page.getByRole("button", { name: "Biogeographic Realms" }).click();
    await page.getByRole("button", { name: "Earth Forces" }).click();
    const stage = await page.getByTestId("atlas-globe-stage").boundingBox();
    const controls = await page.getByTestId("atlas-globe-controls").boundingBox();
    const attrib = await page.locator(".globe-attrib").boundingBox();
    if (!stage || !controls) errors.push("atlas globe stage or controls missing");
    else {
      if (controls.y + 1 < stage.y + stage.height) errors.push("atlas controls overlap the globe canvas");
      if (attrib && boxesOverlap(controls, attrib)) errors.push("atlas controls overlap map attribution");
    }
    await page.getByRole("button", { name: /Key/ }).click();
    const key = await page.getByTestId("atlas-globe-key").boundingBox();
    if (!key) errors.push("atlas key drawer missing");
    else if (stage && boxesOverlap(key, stage)) errors.push("atlas key overlaps the globe canvas");
    else if (attrib && boxesOverlap(key, attrib)) errors.push("atlas key overlaps map attribution");
  }

  await context.close();
  return errors;
}

async function inspectFooter(browser, viewport) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
  const page = await context.newPage();
  const errors = [];
  attachErrorCollectors(page, errors);
  await seedStorage(page, { tutorialDone: true });
  for (const route of ["/", "/atlas", "/profile", "/groups"]) {
    await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded", timeout: 30000 });
    const footer = page.locator("footer");
    await footer.first().waitFor({ timeout: 15000 }).catch(() => undefined);
    if ((await footer.count()) === 0) errors.push(`${route} missing footer`);
    else if (!(await footer.first().isVisible())) errors.push(`${route} footer not visible`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (overflow) errors.push(`${route} footer viewport horizontal overflow`);
  }
  await page.goto(`${BASE}/play`, { waitUntil: "domcontentloaded", timeout: 30000 });
  if ((await page.locator("footer").count()) === 0) errors.push("/play hub missing footer");
  await page.goto(`${BASE}/play/daily`, { waitUntil: "domcontentloaded", timeout: 30000 });
  if ((await page.locator("footer").count()) > 0) errors.push("/play/daily should not render the site footer");
  await context.close();
  return errors;
}

function collectInvariantTasks(browser) {
  const tasks = [];

  for (const viewport of VIEWPORTS) {
    for (const route of ROUTES) {
      const states = route === "/play/daily" ? ["guess", "reveal", "warmup"] : route === "/birds" ? ["guess", "reveal"] : ["page"];
      for (const state of states) {
        tasks.push({
          label: `${viewport.name} ${viewport.width}x${viewport.height} ${route} ${state}`,
          run: () => inspectScenario(browser, viewport, route, state),
        });
      }
    }
  }

  const cursorViewports = [
    { name: "phone-390", width: 390, height: 844 },
    { name: "desktop-1280", width: 1280, height: 800 },
  ];
  for (const viewport of cursorViewports) {
    for (const route of ["/", "/play", "/play/daily", "/connections", "/cousins", "/transect", "/atlas", "/scan", "/why", "/profile", "/groups"]) {
      tasks.push({
        label: `${viewport.name} ${viewport.width}x${viewport.height} ${route} cursor`,
        run: () => inspectCursor(browser, viewport, route),
      });
    }
  }

  for (const viewport of [
    { name: "desktop-1280", width: 1280, height: 800 },
    { name: "desktop-1280-short", width: 1280, height: 720 },
    { name: "phone-390", width: 390, height: 844 },
  ]) {
    tasks.push({
      label: `${viewport.name} ${viewport.width}x${viewport.height} field-guide`,
      run: () => inspectFieldGuide(browser, viewport),
    });
  }

  tasks.push({
    label: "desktop-1280 1280x800 /play specimen-card",
    run: () => inspectSpecimenCard(browser, { name: "desktop-1280", width: 1280, height: 800 }),
  });

  for (const viewport of [
    { name: "phone-390", width: 390, height: 844 },
    { name: "tablet-768", width: 768, height: 1024 },
    { name: "tablet-1024", width: 1024, height: 768 },
    { name: "desktop-1280", width: 1280, height: 800 },
    { name: "desktop-1440", width: 1440, height: 900 },
  ]) {
    tasks.push({
      label: `${viewport.name} ${viewport.width}x${viewport.height} /play wave17`,
      run: () => inspectWave17(browser, viewport),
    });
  }

  for (const viewport of [
    { name: "desktop-1280", width: 1280, height: 800 },
    { name: "desktop-1024", width: 1024, height: 768 },
    { name: "desktop-1440", width: 1440, height: 900 },
  ]) {
    tasks.push({
      label: `${viewport.name} ${viewport.width}x${viewport.height} /play popover-overlap`,
      run: () => inspectPlayPopovers(browser, viewport),
    });
  }

  tasks.push({
    label: "phone-390 390x844 /play specimen-sheet",
    run: () => inspectSpecimenSheet(browser, { name: "phone-390", width: 390, height: 844 }),
  });
  tasks.push({
    label: "phone-390 390x844 /play mobile-ux",
    run: () => inspectMobilePlayUx(browser, { name: "phone-390", width: 390, height: 844 }),
  });
  tasks.push({
    label: "phone-360 360x780 /play mobile-ux",
    run: () => inspectMobilePlayUx(browser, { name: "phone-360", width: 360, height: 780 }),
  });
  tasks.push({
    label: "phone-390 390x844 /play settings-sheet",
    run: () => inspectMobileSettingsSheet(browser, { name: "phone-390", width: 390, height: 844 }),
  });

  for (const viewport of [
    { name: "phone-390", width: 390, height: 844 },
    { name: "desktop-1280", width: 1280, height: 800 },
  ]) {
    tasks.push({
      label: `${viewport.name} ${viewport.width}x${viewport.height} daily-scorecard-close`,
      run: () => inspectDailyScorecardClose(browser, viewport),
    });
  }

  for (const viewport of [
    { name: "phone-390", width: 390, height: 844 },
    { name: "desktop-1280", width: 1280, height: 800 },
    { name: "desktop-1440", width: 1440, height: 900 },
  ]) {
    tasks.push({
      label: `${viewport.name} ${viewport.width}x${viewport.height} wave18`,
      run: () => inspectWave18(browser, viewport),
    });
  }

  for (const viewport of [
    { name: "phone-360", width: 360, height: 780 },
    { name: "phone-390", width: 390, height: 844 },
    { name: "phone-430", width: 430, height: 932 },
    { name: "desktop-1440", width: 1440, height: 900 },
  ]) {
    tasks.push({
      label: `${viewport.name} ${viewport.width}x${viewport.height} wave20`,
      run: () => inspectWave20(browser, viewport),
    });
  }

  for (const viewport of [
    { name: "phone-360", width: 360, height: 780 },
    { name: "phone-390", width: 390, height: 844 },
    { name: "tablet-768", width: 768, height: 1024 },
    { name: "desktop-1280", width: 1280, height: 800 },
  ]) {
    tasks.push({
      label: `${viewport.name} ${viewport.width}x${viewport.height} footer`,
      run: () => inspectFooter(browser, viewport),
    });
  }

  return tasks;
}

const server = startServer();
let browser;
const failures = [];
let passed = 0;

try {
  await waitForServer(server.getOutput);
  browser = await chromium.launch({
    headless: true,
    args: [
      "--disable-dev-shm-usage",
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding",
    ],
  });

  const tasks = shardTasks(collectInvariantTasks(browser), SHARD);
  console.log(
    `Running ${tasks.length} UI invariant checks (shard ${SHARD.index}/${SHARD.total}, concurrency ${CONCURRENCY})`,
  );

  await mapPool(tasks, CONCURRENCY, async (task) => {
    const started = Date.now();
    const errors = await task.run();
    const elapsed = Date.now() - started;
    if (errors.length > 0) {
      failures.push({ label: task.label, errors });
      console.error(`fail ${task.label} (${elapsed}ms)`);
    } else {
      passed += 1;
      console.log(`ok ${task.label} (${elapsed}ms)`);
    }
  });
} finally {
  if (browser) await browser.close();
  if (server.child.pid) {
    try {
      process.kill(-server.child.pid, "SIGTERM");
    } catch {
      server.child.kill("SIGTERM");
    }
  }
}

if (failures.length > 0) {
  console.error(JSON.stringify(failures, null, 2));
  process.exit(1);
}

console.log(
  `Playwright UI invariants passed for ${passed} route/viewport/state checks (shard ${SHARD.index}/${SHARD.total})`,
);
