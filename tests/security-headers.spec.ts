import { expect, test } from "@playwright/test";

const PAGES = ["/", "/play", "/play/daily", "/atlas", "/scan", "/why", "/profile", "/birds", "/paths", "/connections", "/cousins", "/transect"] as const;

const REQUIRED_HEADERS: Record<string, string | RegExp> = {
  "strict-transport-security": /max-age=63072000/i,
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": /camera=\(self\)/i,
  "cross-origin-opener-policy": "same-origin",
  "content-security-policy": /frame-ancestors 'none'/,
};

function isCspViolation(text: string): boolean {
  return /content security policy|refused to (load|execute|connect|apply)|violat(?:e|es|ed) .*directive/i.test(text);
}

test.describe("security headers and CSP", () => {
  for (const path of PAGES) {
    test(`returns security headers on ${path}`, async ({ request }) => {
      const response = await request.get(path);
      expect(response.ok()).toBeTruthy();
      const headers = response.headers();
      for (const [key, expected] of Object.entries(REQUIRED_HEADERS)) {
        const value = headers[key];
        expect(value, `${path} missing ${key}`).toBeTruthy();
        if (typeof expected === "string") expect(value.toLowerCase()).toBe(expected.toLowerCase());
        else expect(value).toMatch(expected);
      }
      expect(headers["content-security-policy"]).toContain("https://server.arcgisonline.com");
      expect(headers["content-security-policy"]).toContain("worker-src");
    });
  }

  for (const path of PAGES) {
    test(`loads ${path} with zero CSP console violations`, async ({ page }) => {
      const violations: string[] = [];
      page.on("console", (message) => {
        const text = message.text();
        if (isCspViolation(text)) violations.push(text);
      });
      page.on("pageerror", (error) => {
        if (isCspViolation(error.message)) violations.push(error.message);
      });
      await page.addInitScript(() => {
        window.localStorage.setItem("biotap:v1:tutorialDone", "1");
      });
      await page.goto(path, { waitUntil: "domcontentloaded" });
      if (path === "/" || path === "/play/daily" || path === "/atlas" || path === "/birds") {
        await page.locator(".maplibregl-canvas, canvas").first().waitFor({ state: "visible", timeout: 30_000 }).catch(() => undefined);
      }
      await page.waitForLoadState("load");
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            requestAnimationFrame(() => requestAnimationFrame(() => resolve(null)));
          }),
      );
      expect(violations, violations.join("\n")).toEqual([]);
    });
  }
});
