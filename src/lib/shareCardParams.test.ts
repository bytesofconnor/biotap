import { describe, expect, it } from "vitest";
import {
  parseDossierShareParams,
  parseResultShareParams,
  passportFromName,
} from "./shareCardParams";

describe("share card params", () => {
  it("never throws on garbage dossier params and fills defaults", () => {
    const card = parseDossierShareParams(new URLSearchParams("name=&found=nope&emblem=dragon"));
    expect(card.name).toBe("Naturalist");
    expect(card.found).toBe(0);
    expect(card.emblem).toBe("compass");
    expect(card.pips).toHaveLength(7);
    expect(card.passport).toHaveLength(4);
  });

  it("parses a daily result card and stays numeric", () => {
    const card = parseResultShareParams(
      new URLSearchParams("mode=daily&n=18&score=570&km=12,86,640,2410,41&pct=100,82,55,20,96&instinct=4/5"),
    );
    expect(card.mode).toBe("daily");
    if (card.mode !== "daily") throw new Error("expected daily");
    expect(card.score).toBe(570);
    expect(card.rounds).toHaveLength(5);
    expect(card.instinct).toBe("4/5");
    expect(card.closestKm).toBe(12);
  });

  it("parses connections, cousins, and transect modes", () => {
    const connections = parseResultShareParams(new URLSearchParams("mode=connections&solved=3&rows=1111|2222"));
    expect(connections.mode).toBe("connections");
    const cousins = parseResultShareParams(new URLSearchParams("mode=cousins&score=4&hits=1,1,0,1,1"));
    expect(cousins.mode).toBe("cousins");
    const transect = parseResultShareParams(new URLSearchParams("mode=transect&score=400&hits=1,0,1,0,1"));
    expect(transect.mode).toBe("transect");
  });

  it("builds a stable 4-character passport from a display name", () => {
    expect(passportFromName("Naturalist #8F13")).toMatch(/^[A-Z0-9]{4}$/);
    expect(passportFromName("Naturalist #8F13")).toBe(passportFromName("Naturalist #8F13"));
  });
});
