import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { setTimeout as delay } from "node:timers/promises";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const PORT = Number(process.env.E2E_PORT ?? 3001);
const BASE = `http://127.0.0.1:${PORT}`;
const ROUTES = ["/", "/play", "/birds", "/atlas", "/stats", "/groups"];
const VIEWPORTS = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "mobile", width: 390, height: 844 },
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
  return /Hydration failed|did not match/i.test(text);
}

async function inspectRoute(page, route, viewport) {
  const errors = [];
  page.on("console", (msg) => {
    const text = msg.text();
    if (msg.type() === "error" || isHydrationMessage(text)) {
      errors.push(`console.${msg.type()}: ${text}`);
    }
  });
  page.on("pageerror", (error) => {
    errors.push(`pageerror: ${error.message}`);
  });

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
        startOnTodaysGlobe: true,
      }),
    );
  });

  await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(1200);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (overflow) errors.push("horizontal overflow");

  if (viewport.name === "desktop" && (route === "/play" || route === "/birds")) {
    const canvas = page.locator("canvas").first();
    await canvas.waitFor({ timeout: 30000 });
    await page.waitForTimeout(800);
    const box = await canvas.boundingBox();
    if (!box) {
      errors.push("gameplay globe canvas missing");
    } else {
      await page.mouse.click(box.x + box.width * 0.52, box.y + box.height * 0.48);
      await page.getByRole("button", { name: "Earth forces overlay" }).waitFor({ timeout: 15000 });
      const wrapped = await page.evaluate(() => {
        const bar = document.querySelector('[data-testid="hud-pill-bar"]');
        if (!bar) return true;
        const barRect = bar.getBoundingClientRect();
        if (barRect.height > 64) return true;
        return [...bar.children].some((child) => child.getBoundingClientRect().top - barRect.top > 20);
      });
      if (wrapped) errors.push("desktop reveal HUD pill bar wrapped onto multiple rows");
    }
  }

  return errors;
}

const server = startServer();
let browser;
const failures = [];

try {
  await waitForServer(server.getOutput);
  browser = await chromium.launch({ headless: true });

  for (const viewport of VIEWPORTS) {
    for (const route of ROUTES) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
      });
      const page = await context.newPage();
      const errors = await inspectRoute(page, route, viewport);
      if (errors.length > 0) {
        failures.push({ route, viewport: viewport.name, errors });
      } else {
        console.log(`ok ${viewport.name} ${route}`);
      }
      await context.close();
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

console.log(`Playwright UI invariants passed for ${ROUTES.length} routes × ${VIEWPORTS.length} viewports`);
