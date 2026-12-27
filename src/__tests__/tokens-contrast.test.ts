import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "../..");
const TOKENS = readFileSync(path.join(ROOT, "src/styles/tokens.css"), "utf8");

function token(name: string): string {
  const match = TOKENS.match(new RegExp(`${name}:\\s*([^;]+);`));
  if (!match?.[1]) throw new Error(`Missing token ${name}`);
  return match[1].trim();
}

function hexToRgb(hex: string): [number, number, number] {
  const raw = hex.replace("#", "");
  return [0, 2, 4].map((index) => Number.parseInt(raw.slice(index, index + 2), 16)) as [number, number, number];
}

function channel(value: number): number {
  const scaled = value / 255;
  return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((left, right) => right - left);
  return (hi + 0.05) / (lo + 0.05);
}

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, files);
    else if (/\.(tsx|ts|css)$/.test(entry)) files.push(full);
  }
  return files;
}

describe("WCAG AA token contrast matrix", () => {
  it("meets the specified ink, brass, and control-border contrast floors", () => {
    const surfaceCard = token("--surface-card");
    const surfaceElevated = token("--surface-elevated");
    expect(contrast(token("--ink-primary"), surfaceCard)).toBeGreaterThanOrEqual(7);
    expect(contrast(token("--ink-secondary"), surfaceCard)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("--ink-muted"), surfaceCard)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("--ink-muted"), surfaceElevated)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("--ink-on-brass"), token("--accent-brass"))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("--ink-on-coral"), token("--accent-coral"))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("--accent-coral"), surfaceCard)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("--border-control"), surfaceCard)).toBeGreaterThanOrEqual(3);
  });

  it("keeps the 11px type floor and avoids sub-11px arbitrary classes", () => {
    const floor = token("--text-2xs");
    expect(floor.endsWith("rem")).toBe(true);
    expect(Number.parseFloat(floor)).toBeGreaterThanOrEqual(0.6875);
    const offenders = walk(path.join(ROOT, "src")).filter((file) => {
      const source = readFileSync(file, "utf8");
      return /text-\[9px\]|text-\[10px\]/.test(source);
    });
    expect(offenders).toEqual([]);
  });
});
