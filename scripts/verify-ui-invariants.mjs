import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { setTimeout as delay } from "node:timers/promises";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const PORT = Number(process.env.E2E_PORT ?? 3001);
const BASE = `http://127.0.0.1:${PORT}`;
const ROUTES = ["/", "/play", "/birds", "/atlas", "/stats", "/groups"];
const VIEWPORTS = [
  { name: "phone-360", width: 360, height: 780 },
  { name: "phone-390", width: 390, height: 844 },
  { name: "phone-430", width: 430, height: 932 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1280", width: 1280, height: 800 },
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

function isHydrationMessage(text) {
  return /Hydration failed|did not match|hydrating/i.test(text);
}

function attachErrorCollectors(page, errors) {
  page.on("console", (msg) => {
    const text = msg.text();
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

    for (const el of document.querySelectorAll("a, button, [role='button'], .hud-pill-item")) {
      if (!visible(el)) continue;
      if (el.scrollWidth > el.clientWidth + 2) {
        const label = (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().slice(0, 48);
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

  if ((route === "/play" || route === "/birds") && viewport.width === 390 && viewport.height === 844 && state !== "reveal") {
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

async function revealRound(page) {
  const canvas = page.locator("canvas").first();
  await canvas.waitFor({ timeout: 30000 });
  await page.waitForTimeout(800);
  const box = await canvas.boundingBox();
  if (!box) throw new Error("gameplay globe canvas missing");
  await page.mouse.click(box.x + box.width * 0.52, box.y + box.height * 0.42);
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
  await page.waitForTimeout(1200);

  if (state === "warmup") {
    await page.getByRole("button", { name: "Start warm-up" }).click();
    if (viewport.width >= 1024) {
      await page.getByTestId("field-specimen-card").getByRole("heading", { name: "Galápagos Marine Iguana" }).waitFor({ timeout: 10000 });
    } else {
      await page.getByRole("heading", { level: 1, name: "Galápagos Marine Iguana" }).waitFor({ timeout: 10000 });
    }
  }

  if (route === "/play" || route === "/birds") {
    await page.locator("canvas").first().waitFor({ timeout: 30000 });
    await page.waitForTimeout(600);
  }

  if (state === "reveal") {
    await revealRound(page);
    await page.waitForTimeout(400);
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
  await page.waitForTimeout(800);
  if (route === "/play") await page.locator("canvas").first().waitFor({ timeout: 30000 });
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
  await page.goto(`${BASE}/play`, { waitUntil: "domcontentloaded", timeout: 30000 });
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
    if (box.x > viewport.width * 0.28) errors.push("specimen card is not docked on the left");
    const pills = await page.locator('[data-testid="hud-pill-bar"]').boundingBox();
    if (pills && box.y < pills.y + pills.height + 8) {
      errors.push(`specimen card overlaps HUD pills (card top ${Math.round(box.y)} < pills bottom ${Math.round(pills.y + pills.height)} + 8)`);
    }
  }
  const image = card.locator("img").first();
  try {
    await image.waitFor({ timeout: 15000 });
    const naturalWidth = await image.evaluate((img) => img.naturalWidth);
    if (!(naturalWidth > 0)) errors.push(`specimen photo naturalWidth ${naturalWidth}`);
  } catch (error) {
    errors.push(`specimen photo missing: ${error.message}`);
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (overflow) errors.push("desktop specimen card horizontal overflow");
  await card.getByRole("button", { name: /Inspect .* photo/ }).click();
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
  await page.goto(`${BASE}/play`, { waitUntil: "domcontentloaded", timeout: 30000 });
  const open = page.locator('[data-testid="specimen-open"]');
  await open.waitFor({ timeout: 20000 });
  await open.click();
  const sheet = page.locator('[data-testid="field-specimen-sheet"]');
  await sheet.waitFor({ timeout: 10000 });
  if (!(await sheet.isVisible())) errors.push("mobile specimen sheet not visible");
  const box = await sheet.boundingBox();
  if (!box) errors.push("mobile specimen sheet missing");
  else {
    if (box.x < 0) errors.push(`specimen sheet left ${Math.round(box.x)} < 0`);
    if (box.y < 0) errors.push(`specimen sheet top ${Math.round(box.y)} < 0`);
    if (box.x + box.width > viewport.width + 1) {
      errors.push(`specimen sheet right ${Math.round(box.x + box.width)} > ${viewport.width}`);
    }
    if (box.y + box.height > viewport.height + 1) {
      errors.push(`specimen sheet bottom ${Math.round(box.y + box.height)} > ${viewport.height}`);
    }
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (overflow) errors.push("mobile specimen sheet horizontal overflow");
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
  await page.goto(`${BASE}/play`, { waitUntil: "domcontentloaded", timeout: 30000 });
  const card = page.locator('[data-testid="field-specimen-dock"]');
  await card.waitFor({ timeout: 20000 });
  const cardBox = await card.boundingBox();
  const pills = await page.locator('[data-testid="hud-pill-bar"]').boundingBox();
  if (!cardBox) errors.push("specimen card missing");
  if (!pills) errors.push("HUD pill bar missing");
  if (cardBox && pills && cardBox.y < pills.y + pills.height + 8) {
    errors.push(`card top ${Math.round(cardBox.y)} < pill bottom ${Math.round(pills.y + pills.height)} + 8`);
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
    const occluded = await page.evaluate(() => {
      const panel = document.querySelector('[data-testid="globe-settings-panel"]');
      const dock = document.querySelector('[data-testid="field-specimen-dock"]');
      if (!panel || !dock) return true;
      const rect = panel.getBoundingClientRect();
      const sample = document.elementFromPoint(rect.left + rect.width / 2, rect.top + Math.min(24, rect.height / 2));
      return !sample || (!panel.contains(sample) && dock.contains(sample));
    });
    if (occluded) errors.push("globe settings panel is occluded by the Field Specimen Card");
    const settingsZ = await settings.evaluate((el) => Number(window.getComputedStyle(el).zIndex) || 0);
    const headerZ = await page.locator('[data-testid="play-top-hud"]').evaluate((el) => Number(window.getComputedStyle(el).zIndex) || 0);
    const cardZ = await card.evaluate((el) => Number(window.getComputedStyle(el).zIndex) || 0);
    if (Math.max(settingsZ, headerZ) <= cardZ) {
      errors.push(`globe settings stacking ${Math.max(settingsZ, headerZ)} is not above card z-index ${cardZ}`);
    }
  }
  await page.keyboard.press("Escape");
  await settings.waitFor({ state: "hidden", timeout: 5000 }).catch(() => errors.push("Escape did not close globe settings"));

  await page.getByRole("button", { name: "Hint" }).click();
  const hint = page.locator('[data-testid="hint-panel"]');
  await hint.waitFor({ timeout: 10000 });
  const hintBox = await hint.boundingBox();
  const cardBoxAfter = await card.boundingBox();
  if (!hintBox) errors.push("hint panel missing");
  else {
    if (hintBox.x < 0 || hintBox.y < 0 || hintBox.x + hintBox.width > viewport.width + 1 || hintBox.y + hintBox.height > viewport.height + 1) {
      errors.push("hint panel outside viewport");
    }
    if (cardBoxAfter && rectsIntersect(hintBox, cardBoxAfter)) errors.push("hint panel intersects Field Specimen Card");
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
  await context.close();
  return errors;
}

async function inspectFooter(browser, viewport) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
  const page = await context.newPage();
  const errors = [];
  attachErrorCollectors(page, errors);
  await seedStorage(page, { tutorialDone: true });
  for (const route of ["/", "/atlas", "/stats", "/groups"]) {
    await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded", timeout: 30000 });
    const footer = page.locator("footer");
    if ((await footer.count()) === 0) errors.push(`${route} missing footer`);
    else if (!(await footer.first().isVisible())) errors.push(`${route} footer not visible`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (overflow) errors.push(`${route} footer viewport horizontal overflow`);
  }
  await page.goto(`${BASE}/play`, { waitUntil: "domcontentloaded", timeout: 30000 });
  if ((await page.locator("footer").count()) > 0) errors.push("/play should not render the site footer");
  await context.close();
  return errors;
}

const server = startServer();
let browser;
const failures = [];
let passed = 0;

try {
  await waitForServer(server.getOutput);
  browser = await chromium.launch({ headless: true });

  for (const viewport of VIEWPORTS) {
    for (const route of ROUTES) {
      const states = route === "/play" ? ["guess", "reveal", "warmup"] : route === "/birds" ? ["guess", "reveal"] : ["page"];
      for (const state of states) {
        const errors = await inspectScenario(browser, viewport, route, state);
        const label = `${viewport.name} ${viewport.width}x${viewport.height} ${route} ${state}`;
        if (errors.length > 0) {
          failures.push({ label, errors });
        } else {
          passed += 1;
          console.log(`ok ${label}`);
        }
      }
    }
  }

  const cursorViewports = [
    { name: "phone-390", width: 390, height: 844 },
    { name: "desktop-1280", width: 1280, height: 800 },
  ];
  for (const viewport of cursorViewports) {
    for (const route of ["/", "/play", "/atlas", "/stats", "/groups"]) {
      const errors = await inspectCursor(browser, viewport, route);
      const label = `${viewport.name} ${viewport.width}x${viewport.height} ${route} cursor`;
      if (errors.length > 0) failures.push({ label, errors });
      else {
        passed += 1;
        console.log(`ok ${label}`);
      }
    }
  }

  for (const viewport of [
    { name: "desktop-1280", width: 1280, height: 800 },
    { name: "desktop-1280-short", width: 1280, height: 720 },
    { name: "phone-390", width: 390, height: 844 },
  ]) {
    const errors = await inspectFieldGuide(browser, viewport);
    const label = `${viewport.name} ${viewport.width}x${viewport.height} field-guide`;
    if (errors.length > 0) failures.push({ label, errors });
    else {
      passed += 1;
      console.log(`ok ${label}`);
    }
  }

  {
    const errors = await inspectSpecimenCard(browser, { name: "desktop-1280", width: 1280, height: 800 });
    const label = "desktop-1280 1280x800 /play specimen-card";
    if (errors.length > 0) failures.push({ label, errors });
    else {
      passed += 1;
      console.log(`ok ${label}`);
    }
  }
  for (const viewport of [
    { name: "desktop-1280", width: 1280, height: 800 },
    { name: "desktop-1024", width: 1024, height: 768 },
  ]) {
    const errors = await inspectPlayPopovers(browser, viewport);
    const label = `${viewport.name} ${viewport.width}x${viewport.height} /play popover-overlap`;
    if (errors.length > 0) failures.push({ label, errors });
    else {
      passed += 1;
      console.log(`ok ${label}`);
    }
  }
  {
    const errors = await inspectSpecimenSheet(browser, { name: "phone-390", width: 390, height: 844 });
    const label = "phone-390 390x844 /play specimen-sheet";
    if (errors.length > 0) failures.push({ label, errors });
    else {
      passed += 1;
      console.log(`ok ${label}`);
    }
  }

  for (const viewport of [
    { name: "phone-360", width: 360, height: 780 },
    { name: "phone-390", width: 390, height: 844 },
    { name: "tablet-768", width: 768, height: 1024 },
    { name: "desktop-1280", width: 1280, height: 800 },
  ]) {
    const errors = await inspectFooter(browser, viewport);
    const label = `${viewport.name} ${viewport.width}x${viewport.height} footer`;
    if (errors.length > 0) failures.push({ label, errors });
    else {
      passed += 1;
      console.log(`ok ${label}`);
    }
  }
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

console.log(`Playwright UI invariants passed for ${passed} route/viewport/state checks`);
