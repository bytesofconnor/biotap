import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "./species";
import { SPECIES_COUNT, SPECIES_IDS, SPECIES_ID_SET } from "./catalogMeta";
import { COUSINS_SPECIES, COUSINS_SPECIES_BY_ID } from "./cousinsSpecies";
import { WAVE350_SPECIES_IDS as WAVE350_IDS } from "./wave350Ids";
import { WAVE750_SPECIES_IDS as WAVE750_IDS } from "./wave750Ids";
import { WAVE350_SPECIES_IDS } from "./species-wave350";
import { WAVE750_SPECIES_IDS } from "./species-wave750";
import wave350WhyHere from "./wave350-why-here.json";
import wave750WhyHere from "./wave750-why-here.json";
import { WAVE4_BIOMES } from "./wave4";
import { WAVE5_BIOMES } from "./wave5";
import { WAVE6_BIOMES } from "./wave6";
import { WAVE13_BIOMES } from "./species-wave13";
import { WAVE350_BIOMES, WAVE350_PHOTO_FRAMING, WAVE350_WHY_HERE } from "./species-wave350";
import { WAVE750_BIOMES, WAVE750_PHOTO_FRAMING, WAVE750_WHY_HERE } from "./species-wave750";
import wave4Biomes from "./wave4-biomes.json";
import wave5Biomes from "./wave5-biomes.json";
import wave6Biomes from "./wave6-biomes.json";
import wave13Biomes from "./wave13-biomes.json";
import wave350Biomes from "./wave350-biomes.json";
import wave750Biomes from "./wave750-biomes.json";
import wave350PhotoFraming from "./wave350-photo-framing.json";
import wave750PhotoFraming from "./wave750-photo-framing.json";
import { liveCousinsPairIds } from "@/domain/liveCousinsSchedule";
import { liveConnectionsPuzzleId } from "@/domain/liveConnectionsSchedule";
import { selectScheduledConnectionsId, selectScheduledCousinsPairIds } from "@/domain/speciesSchedule";
import { buildCousinsDaily } from "@/domain/cousinsOrTwins";
import { connectionsPuzzleForDate } from "@/domain/connections";

describe("catalog sidecars", () => {
  it("keeps shell ids, cousins cards, and wave maps aligned with the catalog", () => {
    expect(SPECIES_COUNT).toBe(750);
    expect(SPECIES_IDS).toEqual(SPECIES_CATALOG.map((species) => species.id));
    expect(SPECIES_ID_SET.size).toBe(750);
    expect([...WAVE350_IDS].sort()).toEqual([...WAVE350_SPECIES_IDS].sort());
    expect([...WAVE750_IDS].sort()).toEqual([...WAVE750_SPECIES_IDS].sort());
    expect(wave350WhyHere).toEqual(WAVE350_WHY_HERE);
    expect(wave750WhyHere).toEqual(WAVE750_WHY_HERE);
    expect(wave4Biomes).toEqual(WAVE4_BIOMES);
    expect(wave5Biomes).toEqual(WAVE5_BIOMES);
    expect(wave6Biomes).toEqual(WAVE6_BIOMES);
    expect(wave13Biomes).toEqual(WAVE13_BIOMES);
    expect(wave350Biomes).toEqual(WAVE350_BIOMES);
    expect(wave750Biomes).toEqual(WAVE750_BIOMES);
    expect(wave350PhotoFraming).toEqual(WAVE350_PHOTO_FRAMING);
    expect(wave750PhotoFraming).toEqual(WAVE750_PHOTO_FRAMING);
    expect(COUSINS_SPECIES).toHaveLength(SPECIES_CATALOG.length);
    for (const species of SPECIES_CATALOG) {
      const card = COUSINS_SPECIES_BY_ID[species.id];
      expect(card?.commonName).toBe(species.commonName);
      expect(card?.binomial).toBe(species.binomial);
      expect(card?.taxon).toBe(species.taxon);
      expect(card?.realm).toBe(species.realm);
      expect(card?.conservation).toBe(species.conservation);
      expect(card?.fieldHook).toBe(species.fieldHook);
      expect(card?.fieldNote.family).toBe(species.fieldNote.family);
      expect(card?.fieldNote.order).toBe(species.fieldNote.order);
      expect(card?.fieldNote.biome).toBe(species.fieldNote.biome);
      expect(card?.media.photoUrl).toBe(species.media.photoUrl);
      expect(card?.media.model3dUrl).toBe(species.media.model3dUrl);
    }
  });

  it("keeps the published live cousins and connections boards identical to the scheduler", () => {
    let date = "2027-01-02";
    while (date <= "2027-12-31") {
      expect(liveCousinsPairIds(date), date).toEqual(selectScheduledCousinsPairIds(SPECIES_CATALOG, date));
      expect(liveConnectionsPuzzleId(date), date).toBe(selectScheduledConnectionsId(SPECIES_CATALOG, date));
      expect(buildCousinsDaily(date).map((pair) => pair.id), date).toEqual(liveCousinsPairIds(date));
      expect(connectionsPuzzleForDate(date).id, date).toBe(liveConnectionsPuzzleId(date));
      const next = new Date(`${date}T00:00:00Z`);
      next.setUTCDate(next.getUTCDate() + 1);
      date = next.toISOString().slice(0, 10);
    }
  }, 30000);
});
