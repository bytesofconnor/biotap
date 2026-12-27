import { describe, expect, it } from "vitest";
import { fieldNavItemIsActive } from "@/lib/fieldNav";

describe("fieldNavItemIsActive", () => {
  it("keeps Daily 5 inactive during birds and endless play", () => {
    expect(fieldNavItemIsActive("daily", "/play", new URLSearchParams("mode=birds"))).toBe(false);
    expect(fieldNavItemIsActive("daily", "/play", new URLSearchParams("mode=endless"))).toBe(false);
    expect(fieldNavItemIsActive("daily", "/play/daily", new URLSearchParams())).toBe(true);
    expect(fieldNavItemIsActive("daily", "/play", new URLSearchParams())).toBe(false);
    expect(fieldNavItemIsActive("birds", "/play", new URLSearchParams("mode=birds"))).toBe(true);
    expect(fieldNavItemIsActive("rankings", "/rankings", new URLSearchParams())).toBe(true);
    expect(fieldNavItemIsActive("rankings", "/profile", new URLSearchParams())).toBe(false);
    expect(fieldNavItemIsActive("transect", "/transect", new URLSearchParams())).toBe(true);
    expect(fieldNavItemIsActive("daily", "/transect", new URLSearchParams())).toBe(false);
    expect(fieldNavItemIsActive("cousins", "/cousins", new URLSearchParams())).toBe(true);
    expect(fieldNavItemIsActive("daily", "/cousins", new URLSearchParams())).toBe(false);
    expect(fieldNavItemIsActive("connections", "/connections", new URLSearchParams())).toBe(true);
    expect(fieldNavItemIsActive("scan", "/scan", new URLSearchParams())).toBe(true);
    expect(fieldNavItemIsActive("atlas", "/scan", new URLSearchParams())).toBe(false);
    expect(fieldNavItemIsActive("daily", "/connections", new URLSearchParams())).toBe(false);
  });
});
