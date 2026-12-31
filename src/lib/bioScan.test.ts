import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import {
  catalogNumberForIndex,
  enrichBioScanResult,
  matchCatalogSpecies,
} from "@/lib/bioScan";
import {
  decodeScanImageBase64,
  extractJsonObject,
  parseBioScanModelResult,
} from "@/lib/bioScanShared";

describe("bio-scan catalog matching", () => {
  it("matches binomials case-insensitively and returns a padded catalog number", () => {
    const emperor = SPECIES_CATALOG.find((species) => species.id === "emperor-penguin")!;
    const index = SPECIES_CATALOG.findIndex((species) => species.id === "emperor-penguin");
    const match = matchCatalogSpecies("APTENODYTES FORSTERI", "emperor penguin");
    expect(match?.slug).toBe("emperor-penguin");
    expect(match?.scientificName).toBe(emperor.binomial);
    expect(match?.catalogNumber).toBe(catalogNumberForIndex(index));
    expect(match?.family).toBe(emperor.fieldNote.family);
    expect(match?.className).toBe("Aves");
    expect(match?.catalogNumber).toBe("001");
  });

  it("falls back to a normalized common name when the binomial is missing", () => {
    const match = matchCatalogSpecies("", "Snow Leopard");
    expect(match?.slug).toBe("snow-leopard");
    expect(match?.conservation).toBe("Vulnerable");
  });

  it("returns null for wildlife that is not in the catalog", () => {
    expect(matchCatalogSpecies("Alces alces", "Moose")?.slug).toBe("moose");
    expect(matchCatalogSpecies("Gorilla gorilla", "Western Gorilla")).toBeNull();
  });
});

describe("bio-scan response parsing", () => {
  it("extracts fenced JSON and clamps confidence", () => {
    const parsed = parseBioScanModelResult(
      extractJsonObject(`Here you go:\n\`\`\`json\n{"isWildlife":true,"primary":{"commonName":"Snow Leopard","scientificName":"Panthera uncia","className":"Mammalia","order":"Carnivora","family":"Felidae","confidence":140,"keyFieldMarks":["Long tail"],"habitatNote":"Alpine rock"},"lookalikes":[{"commonName":"Common Leopard","scientificName":"Panthera pardus","confidence":22.4,"distinguishingMark":"Shorter tail, warmer coat"}]}\n\`\`\``),
    );
    expect(parsed.primary.confidence).toBe(100);
    expect(parsed.lookalikes).toHaveLength(1);
    expect(parsed.lookalikes[0]?.confidence).toBe(22);
  });

  it("marks lockReady only for catalog matches at or above 85%", () => {
    const locked = enrichBioScanResult({
      isWildlife: true,
      primary: {
        commonName: "Emperor Penguin",
        scientificName: "Aptenodytes forsteri",
        className: "Aves",
        order: "Sphenisciformes",
        family: "Spheniscidae",
        confidence: 91,
        keyFieldMarks: ["Golden ear patches"],
        habitatNote: "Antarctic ice",
      },
      lookalikes: [],
    });
    expect(locked.lockReady).toBe(true);
    expect(locked.matchedSpeciesSlug).toBe("emperor-penguin");

    const uncertain = enrichBioScanResult({
      ...locked,
      primary: { ...locked.primary, confidence: 72 },
    });
    expect(uncertain.lockReady).toBe(false);
    expect(uncertain.matchedSpeciesSlug).toBe("emperor-penguin");
  });

  it("rejects malformed base64 payloads", () => {
    expect(() => decodeScanImageBase64("%%%")).toThrow(/base64/);
    const decoded = decodeScanImageBase64("data:image/jpeg;base64,abcd");
    expect(decoded.mimeFromDataUrl).toBe("image/jpeg");
    expect(decoded.payload).toBe("abcd");
  });
});
