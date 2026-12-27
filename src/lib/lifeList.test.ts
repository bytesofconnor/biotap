import { beforeEach, describe, expect, it } from "vitest";
import {
  LIFE_LIST_KEY,
  LIFE_LIST_STORAGE_KEY,
  fieldDiscoverySlug,
  loadLifeList,
  mergeLifeListMaps,
  parseLifeListRecord,
  readLifeList,
  recoverLifeListMap,
  removeLifeListEntry,
  resetLifeListCacheForTests,
  stampLifeListEntry,
  stampLifeListSighting,
  stampYear,
  upsertLifeListEntry,
} from "./lifeList";

describe("life list storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetLifeListCacheForTests();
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
    expect(LIFE_LIST_KEY).toBe(LIFE_LIST_STORAGE_KEY);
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

  it("stamps a wild sighting immediately under the shared key", () => {
    const entry = stampLifeListSighting({
      speciesSlug: "snow-leopard",
      commonName: "Snow Leopard",
      scientificName: "Panthera uncia",
      sightingType: "wild",
    });
    expect(entry?.sightingType).toBe("wild");
    expect(window.localStorage.getItem(LIFE_LIST_KEY)).toContain("snow-leopard");
    expect(loadLifeList()["snow-leopard"]?.commonName).toBe("Snow Leopard");
  });

  it("updates optional field notes and can clear a stamp", () => {
    upsertLifeListEntry({
      speciesSlug: "emperor-penguin",
      commonName: "Emperor Penguin",
      scientificName: "Aptenodytes forsteri",
      sightingType: "zoo",
      location: "Como Zoo",
      note: "Huddled by the glass.",
      updatedAt: 10,
    });
    expect(loadLifeList()["emperor-penguin"]?.sightingType).toBe("zoo");
    expect(stampYear(loadLifeList()["emperor-penguin"], 2026)).toBe("2026");
    removeLifeListEntry("emperor-penguin");
    expect(loadLifeList()["emperor-penguin"]).toBeUndefined();
  });

  it("recovers a polluted store and merges the newer remote stamp", () => {
    expect(recoverLifeListMap({ junk: true, "snow-leopard": { speciesSlug: "snow-leopard" } })).toEqual({});
    const local = {
      "snow-leopard": {
        speciesSlug: "snow-leopard",
        commonName: "Snow Leopard",
        scientificName: "Panthera uncia",
        sightingType: "wild" as const,
        updatedAt: 1,
      },
    };
    const remote = {
      "snow-leopard": {
        speciesSlug: "snow-leopard",
        commonName: "Snow Leopard",
        scientificName: "Panthera uncia",
        sightingType: "zoo" as const,
        location: "San Diego Zoo",
        updatedAt: 9,
      },
    };
    expect(mergeLifeListMaps(local, remote)["snow-leopard"]?.sightingType).toBe("zoo");
  });

  it("keeps a Convex photo URL after a reload", () => {
    expect(
      parseLifeListRecord({
        "snow-leopard": {
          speciesSlug: "snow-leopard",
          commonName: "Snow Leopard",
          scientificName: "Panthera uncia",
          sightingType: "wild",
          photoDataUrl: "https://example.convex.cloud/api/storage/abc",
          photoStorageId: "kg123",
          updatedAt: 4,
        },
      })["snow-leopard"]?.photoDataUrl,
    ).toMatch(/^https:\/\//);
  });
});
