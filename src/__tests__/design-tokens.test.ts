import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const TOKENS = readFileSync(path.resolve(__dirname, "../styles/tokens.css"), "utf8");
const PRIMITIVES = readFileSync(path.resolve(__dirname, "../styles/primitives.css"), "utf8");

describe("Field Atlas design tokens", () => {
  it("defines spacing, type, radius, elevation, and header scales", () => {
    for (const token of [
      "--space-1",
      "--space-4",
      "--space-section",
      "--text-sm",
      "--text-2xl",
      "--radius-card",
      "--elev-card",
      "--header-h",
      "--tap-min",
    ]) {
      expect(TOKENS).toContain(token);
    }
  });

  it("exports shared primitives for header, rows, chips, and buttons", () => {
    for (const cls of [".ds-header", ".ds-row", ".ds-chip", ".ds-btn-primary", ".ds-card", ".home-hero"]) {
      expect(PRIMITIVES).toContain(cls);
    }
  });

  it("keeps home stat labels single-line and species scores on one compact row", () => {
    expect(PRIMITIVES).toMatch(/\.ds-stat-label\s*\{[^}]*white-space:\s*nowrap;/);
    expect(PRIMITIVES).toMatch(/\.ds-stat\s*\{[^}]*height:\s*100%;/);
    expect(PRIMITIVES).toMatch(/\.home-stats\s*\{[^}]*align-items:\s*stretch;/);
    expect(PRIMITIVES).toMatch(/\.home-species-perf-row\s*\{[^}]*justify-content:\s*space-between;/);
    expect(PRIMITIVES).toMatch(/\.home-species-perf \.tnum\s*\{[^}]*font-variant-numeric:\s*tabular-nums;/);
    expect(PRIMITIVES).toMatch(/\.home-species-perf \.tnum\s*\{[^}]*text-align:\s*right;/);
  });
});
