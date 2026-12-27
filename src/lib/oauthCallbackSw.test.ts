import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SW_SOURCE = readFileSync(path.resolve(__dirname, "../../public/sw.js"), "utf8");

describe("service worker OAuth callback handling", () => {
  it("lets Convex Auth ?code= navigations reach the network instead of the guest shell cache", () => {
    expect(SW_SOURCE).toMatch(/function isAuthCallbackRequest/);
    expect(SW_SOURCE).toMatch(/url\.searchParams\.has\("code"\)/);
    expect(SW_SOURCE).toMatch(/if \(isAuthCallbackRequest\(url\)\) return;/);
    expect(SW_SOURCE).toMatch(/if \(isAuthCallbackRequest\(url\)\) \{\s*return fetch\(request\);/);
  });
});
