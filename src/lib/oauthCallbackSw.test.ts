import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SW_SOURCE = readFileSync(path.resolve(__dirname, "../../public/sw.js"), "utf8");
const OFFLINE_PROVIDER_SOURCE = readFileSync(
  path.resolve(__dirname, "../components/OfflineProvider.tsx"),
  "utf8",
);

describe("service worker OAuth callback handling", () => {
  it("lets Convex Auth ?code= navigations reach the network instead of the guest shell cache", () => {
    expect(SW_SOURCE).toMatch(/function isAuthCallbackRequest/);
    expect(SW_SOURCE).toMatch(/url\.searchParams\.has\("code"\)/);
    expect(SW_SOURCE).toMatch(/if \(isAuthCallbackRequest\(url\)\) return;/);
  });

  it("fetches navigations by URL so redirect:manual opaqueredirect cannot swallow the OAuth 307", () => {
    expect(SW_SOURCE).toMatch(/function fetchNavigation/);
    expect(SW_SOURCE).toMatch(/redirect:\s*"follow"/);
    expect(SW_SOURCE).toMatch(/fetchWithTimeout\(request\.url/);
    expect(SW_SOURCE).not.toMatch(/return fetch\(request\);/);
    expect(SW_SOURCE).toMatch(/async function networkFirstNavigation[\s\S]*fetchNavigation\(request/);
  });

  it("activates a new worker before precache so an older interceptor cannot keep controlling the client", () => {
    const install = SW_SOURCE.slice(
      SW_SOURCE.indexOf('self.addEventListener("install"'),
      SW_SOURCE.indexOf('self.addEventListener("activate"'),
    );
    expect(install.indexOf("skipWaiting")).toBeGreaterThan(-1);
    expect(install.indexOf("skipWaiting")).toBeLessThan(install.indexOf("precache"));
    expect(SW_SOURCE).toMatch(/self\.clients\.claim\(\)/);
    expect(OFFLINE_PROVIDER_SOURCE).toMatch(/SKIP_WAITING/);
  });
});
