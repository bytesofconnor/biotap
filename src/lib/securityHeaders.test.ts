import { describe, expect, it } from "vitest";
import {
  HSTS_VALUE,
  PERMISSIONS_POLICY_VALUE,
  REQUIRED_SECURITY_HEADER_KEYS,
  buildContentSecurityPolicy,
  buildSecurityHeaders,
} from "./securityHeaders";

describe("security headers", () => {
  it("sets the production header suite including HSTS preload", () => {
    const headers = Object.fromEntries(buildSecurityHeaders({ isDev: false }).map((header) => [header.key.toLowerCase(), header.value]));
    for (const key of REQUIRED_SECURITY_HEADER_KEYS) {
      expect(headers[key], key).toBeTruthy();
    }
    expect(headers["strict-transport-security"]).toBe(HSTS_VALUE);
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toBe(PERMISSIONS_POLICY_VALUE);
    expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
  });

  it("allows MapLibre, tiles, photos, Convex, workers, and audio without wildcard sources", () => {
    const csp = buildContentSecurityPolicy({ isDev: false });
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("worker-src 'self' blob:");
    expect(csp).toContain("https://server.arcgisonline.com");
    expect(csp).toContain("https://tiles.maps.eox.at");
    expect(csp).toContain("https://thumb.wikimedia.org");
    expect(csp).toContain("https://*.convex.cloud");
    expect(csp).toContain("wss://*.convex.cloud");
    expect(csp).toContain("'wasm-unsafe-eval'");
    expect(csp).not.toMatch(/(^|[\s;])'unsafe-eval'/);
    expect(csp).toContain("connect-src 'self' blob: data:");
    expect(csp).not.toMatch(/(?:^|;\s)default-src \*/);
  });
});
