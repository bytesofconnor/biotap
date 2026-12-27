import { beforeEach, describe, expect, it } from "vitest";
import {
  LIFE_LIST_STORAGE_KEY,
  fieldDiscoverySlug,
  parseLifeListRecord,
  readLifeList,
  stampLifeListEntry,
} from "@/lib/lifeList";

describe("life list storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("reads and writes the shared biotap_life_list_v1 key", () => {
    stampLifeListEntry({
      speciesSlug: "emperor-penguin",
      commonName: "Emperor Penguin",
      scientificName: "Aptenodytes forsteri",
      sightingType: "wild",
      sightedDate: "2026-12-27",
      photoDataUrl: "data:image/webp;base64,abcd",
      updatedAt: 1,
    });
    expect(window.localStorage.getItem(LIFE_LIST_STORAGE_KEY)).toContain("emperor-penguin");
    expect(readLifeList()["emperor-penguin"]?.sightingType).toBe("wild");
  });

  it("keeps Field Discovery taxonomy on out-of-catalog stamps", () => {
    const slug = fieldDiscoverySlug("Alces alces", "Moose");
    expect(slug).toBe("field-alces-alces");
    stampLifeListEntry({
      speciesSlug: slug,
      commonName: "Moose",
      scientificName: "Alces alces",
      sightingType: "zoo",
      isFieldDiscovery: true,
      taxonomy: { className: "Mammalia", order: "Artiodactyla", family: "Cervidae" },
      updatedAt: 2,
    });
    expect(readLifeList()[slug]?.isFieldDiscovery).toBe(true);
    expect(readLifeList()[slug]?.taxonomy?.family).toBe("Cervidae");
  });

  it("drops polluted records instead of throwing", () => {
    expect(parseLifeListRecord({ broken: { speciesSlug: 1 } })).toEqual({});
  });
});
