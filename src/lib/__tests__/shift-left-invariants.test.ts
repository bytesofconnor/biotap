import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BIRDS_MODE_SPECIES, BIRD_SPECIES, SPECIES_CATALOG } from "@/data";
import {
  EXCLUDED_FROM_BIRDS_MODE,
  getVerifiedBirdAudio,
  hasBirdModeRecording,
  listVerifiedBirdAudio,
  playbackCandidates,
} from "@/data/verifiedBirdAudio";
import { addDays, buildDailyPuzzle } from "@/domain/daily";
import { habitatElevationHint } from "@/domain/hints";
import { isCleanRangeGeometry, rangeGeometryIssues } from "@/domain/range-geometry";
import { findSpoilerTokens, SPOILER_PLACE_TOKENS } from "@/domain/spoiler";
import { pointInPolygon } from "@/domain/geo";
import {
  binomialLeaksGeography,
  LATIN_GEOGRAPHIC_EPITHETS,
  preGuessSpecimenCardText,
  showBinomialOnSpecimenCard,
  specimenCardSpoilerIssues,
  specimenEcologicalTrait,
  specimenFieldSpecs,
} from "@/domain/specimenCard";
import { fieldRecordingCreditForReveal } from "@/lib/birdCredit";
import { driverForSpecies } from "@/lib/earthForces/drivers";
import { isDriverId } from "@/lib/earthForces/drivers";
import { SPECIMEN_MODELS } from "@/data/specimenModels";
import { PHOTO_FRAMING } from "@/data/photoFraming";
import { PHOTO_FIT_MISMATCH, photoAspect, photoFitForPlate, photoFramingFor, photoMismatch } from "@/domain/photoFraming";

function mp3HeaderOk(bytes: Buffer): boolean {
  if (bytes.length >= 3 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) return true;
  return bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] === 0xfb || bytes[1] === 0xf3 || bytes[1] === 0xf2);
}

describe("shift-left data and gameplay invariants", () => {
  it("keeps every pre-reveal clue, habitat hint, and Birds Mode credit free of place spoilers", () => {
    expect(SPECIES_CATALOG.length).toBeGreaterThanOrEqual(150);
    for (const species of SPECIES_CATALOG) {
      const promptSpoilers = new Set(findSpoilerTokens(species.commonName));
      const preGuessFields = [
        species.fieldHook,
        species.biomeCue,
        species.fieldNote.biome,
        species.fieldNote.climate,
        species.fieldNote.habitat,
        species.fieldNote.elevation,
        specimenEcologicalTrait(species),
        habitatElevationHint(species),
      ];
      expect(findSpoilerTokens(species.fieldHook), `${species.id} clue`).toEqual([]);
      expect(findSpoilerTokens(habitatElevationHint(species)), `${species.id} habitat hint`).toEqual([]);
      for (const text of preGuessFields) {
        expect(
          findSpoilerTokens(text).filter((token) => !promptSpoilers.has(token)),
          `${species.id} pre-guess field ${text}`,
        ).toEqual([]);
      }
      expect(isDriverId(driverForSpecies(species).driverId), `${species.id} driver`).toBe(true);
    }

    for (const bird of BIRDS_MODE_SPECIES) {
      const captions = new Set<string>();
      for (const candidate of playbackCandidates(bird.id)) captions.add(candidate.creditLine);
      expect(captions.size, `${bird.id} credit`).toBeGreaterThan(0);
      for (const caption of captions) {
        const masked = fieldRecordingCreditForReveal(bird.id, false, caption) ?? "";
        expect(findSpoilerTokens(masked), `${bird.id} masked credit`).toEqual([]);
        expect(masked.startsWith("Field recording · "), `${bird.id} masked prefix`).toBe(true);
      }
    }
  });

  it("keeps the pre-guess Field Specimen Card free of geographic spoilers for all 150 species", () => {
    expect(SPECIES_CATALOG.length).toBeGreaterThanOrEqual(150);
    let geoEpithetCount = 0;
    for (const species of SPECIES_CATALOG) {
      const trait = specimenEcologicalTrait(species);
      const specs = specimenFieldSpecs(species);
      const dossier = [species.fieldHook, trait, species.conservation, specs.range, specs.earthForce, specs.elevation].join(" · ");
      const card = preGuessSpecimenCardText(species);
      expect(findSpoilerTokens(dossier), `${species.id} specimen dossier`).toEqual([]);
      expect(specimenCardSpoilerIssues(species), `${species.id} specimen card`).toEqual([]);
      expect(findSpoilerTokens(specs.elevation), `${species.id} elevation spec`).toEqual([]);
      expect(findSpoilerTokens(specs.earthForce), `${species.id} earth force`).toEqual([]);
      expect(findSpoilerTokens(specs.range), `${species.id} range footprint`).toEqual([]);

      const leaks = binomialLeaksGeography(species.binomial);
      if (leaks) {
        geoEpithetCount += 1;
        expect(showBinomialOnSpecimenCard(species, false), `${species.id} hide geo binomial`).toBe(false);
        expect(card.toLowerCase()).not.toContain(species.binomial.toLowerCase());
      } else {
        expect(showBinomialOnSpecimenCard(species, false), `${species.id} keep clean binomial`).toBe(true);
        expect(card.toLowerCase()).toContain(species.binomial.toLowerCase());
      }
      expect(showBinomialOnSpecimenCard(species, true), `${species.id} reveal binomial`).toBe(true);

      const cardBeyondPrompt = card.toLowerCase().replace(species.commonName.toLowerCase(), " ");
      for (const epithet of LATIN_GEOGRAPHIC_EPITHETS) {
        expect(cardBeyondPrompt, `${species.id} latin epithet`).not.toContain(epithet);
      }
      const cardSpoilers = findSpoilerTokens(card);
      const promptSpoilers = new Set(findSpoilerTokens(species.commonName));
      expect(
        cardSpoilers.filter((token) => !promptSpoilers.has(token)),
        `${species.id} card introduced a place spoiler beyond the species prompt`,
      ).toEqual([]);
    }
    expect(geoEpithetCount).toBeGreaterThanOrEqual(26);
    expect(geoEpithetCount).toBeLessThanOrEqual(55);
  });

  it("retags the five audited Earth Force drivers to scientifically accurate labels", () => {
    expect(driverForSpecies(SPECIES_CATALOG.find((species) => species.id === "gran-canaria-giant-lizard")!).driverId).toBe("arid-belt");
    expect(driverForSpecies(SPECIES_CATALOG.find((species) => species.id === "hawaiian-goose")!).driverId).toBe("sky-island");
    expect(driverForSpecies(SPECIES_CATALOG.find((species) => species.id === "baikal-seal")!).driverId).toBe("temperate-forest");
    expect(driverForSpecies(SPECIES_CATALOG.find((species) => species.id === "coelacanth")!).driverId).toBe("gondwana-relic");
    expect(driverForSpecies(SPECIES_CATALOG.find((species) => species.id === "fiji-crested-iguana")!).driverId).toBe("rain-shadow");
  });

  it("points every model3dUrl at an existing sub-800KB GLB under public/models", () => {
    const wired = SPECIES_CATALOG.filter((species) => species.media.model3dUrl);
    expect(wired.length).toBeGreaterThan(0);
    for (const species of wired) {
      const url = species.media.model3dUrl!;
      expect(url.startsWith("/models/"), `${species.id} model path`).toBe(true);
      const file = url.slice("/models/".length);
      const diskPath = join(process.cwd(), "public", "models", file);
      const stat = statSync(diskPath);
      expect(stat.size, `${species.id} glb size`).toBeLessThan(800 * 1024);
      expect(stat.size, `${species.id} glb empty`).toBeGreaterThan(10 * 1024);
      expect(SPECIMEN_MODELS[species.id]?.file, `${species.id} manifest`).toBe(file);
    }
    expect(SPECIES_CATALOG.find((species) => species.id === "leatherback-sea-turtle")?.media.model3dUrl).toBe(
      "/models/leatherback-sea-turtle.ae98bf38.glb",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "stellers-sea-eagle")?.media.model3dUrl).toBeUndefined();
    expect(SPECIES_CATALOG.find((species) => species.id === "andean-condor")?.media.model3dUrl).toBe(
      "/models/andean-condor.add434a5.glb",
    );
    expect(Object.keys(SPECIMEN_MODELS)).toHaveLength(84);
    expect(SPECIES_CATALOG.find((species) => species.id === "bornean-orangutan")?.media.model3dUrl).toBe(
      "/models/bornean-orangutan.fdc01025.glb",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "california-condor")?.media.model3dUrl).toBe(
      "/models/california-condor.0f459804.glb",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "galapagos-tortoise")?.media.model3dUrl).toBe(
      "/models/galapagos-tortoise.c6a9f635.glb",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "tuatara")?.media.model3dUrl).toBe(
      "/models/tuatara.8fc01460.glb",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "saltwater-crocodile")?.media.model3dUrl).toBe(
      "/models/saltwater-crocodile.829e5bd6.glb",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "whale-shark")?.media.model3dUrl).toBe(
      "/models/whale-shark.da9bf331.glb",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "african-grey-parrot")?.media.model3dUrl).toBe(
      "/models/african-grey-parrot.c8e63df4.glb",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "clouded-leopard")?.media.model3dUrl).toBe(
      "/models/clouded-leopard.1f2a0b1c.glb",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "maned-wolf")?.media.model3dUrl).toBe(
      "/models/maned-wolf.91f342f2.glb",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "fennec-fox")?.media.model3dUrl).toBe(
      "/models/fennec-fox.3c825b77.glb",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "keel-billed-toucan")?.media.model3dUrl).toBe(
      "/models/keel-billed-toucan.b3678a5a.glb",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "european-bison")?.media.model3dUrl).toBeUndefined();
  });

  it("ships a transparent cutout plate for every catalog species without a GLB", () => {
    const cutoutSpecies = SPECIES_CATALOG.filter((species) => !species.media.model3dUrl);
    expect(cutoutSpecies.length).toBe(SPECIES_CATALOG.length - 84);
    for (const species of cutoutSpecies) {
      expect(species.media.cutoutUrl, species.id).toBe(`/cutouts/${species.id}.webp`);
      const diskPath = join(process.cwd(), "public", "cutouts", `${species.id}.webp`);
      const stat = statSync(diskPath);
      expect(stat.size, `${species.id} cutout empty`).toBeGreaterThan(8 * 1024);
    }
    for (const species of SPECIES_CATALOG.filter((entry) => entry.media.model3dUrl)) {
      expect(species.media.cutoutUrl, species.id).toBeUndefined();
    }
  });

  it("keeps every species range a closed, bounded, simple, non-zero GeoJSON polygon", () => {
    expect(SPECIES_CATALOG.length).toBeGreaterThanOrEqual(150);
    for (const species of SPECIES_CATALOG) {
      expect(["Polygon", "MultiPolygon"]).toContain(species.range.type);
      const issues = rangeGeometryIssues(species.range);
      expect(issues, `${species.id}: ${issues.map((issue) => issue.reason).join("; ")}`).toEqual([]);
      expect(isCleanRangeGeometry(species.range)).toBe(true);
    }
  });

  it("gives every Birds Mode species a real local MP3 on disk and zero synth fallbacks", () => {
    expect(listVerifiedBirdAudio().length).toBeGreaterThanOrEqual(80);
    expect(BIRDS_MODE_SPECIES.length).toBeGreaterThan(0);

    for (const bird of BIRDS_MODE_SPECIES) {
      expect(hasBirdModeRecording(bird.id), `${bird.id} recording`).toBe(true);
      const entry = getVerifiedBirdAudio(bird.id);
      expect(entry?.fallbackOnly, `${bird.id} fallback`).toBe(false);
      expect(entry?.localPath).toBe(`/audio/birds/${bird.id}.mp3`);
      const diskPath = join(process.cwd(), "public", "audio", "birds", `${bird.id}.mp3`);
      const stat = statSync(diskPath);
      expect(stat.size, `${bird.id} mp3 size`).toBeGreaterThan(10 * 1024);
      const header = readFileSync(diskPath).subarray(0, 3);
      expect(mp3HeaderOk(header), `${bird.id} mp3 header`).toBe(true);
      for (const candidate of playbackCandidates(bird.id)) {
        expect(candidate.url).toBe(`/audio/birds/${bird.id}.mp3`);
        expect(candidate.url.endsWith(".ogg")).toBe(false);
        expect(candidate.creditLine).not.toMatch(/synth/i);
      }
    }

    for (const bird of BIRD_SPECIES) {
      if (BIRDS_MODE_SPECIES.some((entry) => entry.id === bird.id)) continue;
      expect(hasBirdModeRecording(bird.id), `${bird.id} stays out of Birds Mode`).toBe(false);
    }

    for (const id of EXCLUDED_FROM_BIRDS_MODE) {
      expect(BIRDS_MODE_SPECIES.some((bird) => bird.id === id), `${id} excluded`).toBe(false);
    }

    for (const species of SPECIES_CATALOG) {
      expect(species.provenanceLabel?.trim(), `${species.id} provenance`).toBeTruthy();
    }
  });

  it("covers leaked place names and adjective forms in the spoiler token list", () => {
    for (const token of [
      "Chinese",
      "Tasmanian",
      "Philippine",
      "Ethiopian",
      "Ituri",
      "Sierra",
      "Komodo",
      "Flores",
      "Xochimilco",
      "Orinoco",
      "Taklamakan",
      "Sahel",
      "Sonoran",
      "Mojave",
      "Dinaric",
      "Virunga",
      "Bwindi",
      "Aldabra",
      "Socotra",
      "New Caledonia",
      "Caledonian",
      "Great Plains",
    ]) {
      expect(SPOILER_PLACE_TOKENS, token).toContain(token);
    }
  });

  it("keeps pre-reveal traits, hints, and habitat copy free of broken spoiler fragments", () => {
    const fragmentIssues = (text: string): string[] => {
      const value = text.trim();
      const issues: string[] = [];
      if (/^(and|to|of|in)\b/i.test(value)) issues.push("starts with dangling word");
      if (/\b(and|to|of|in)$/i.test(value)) issues.push("ends with dangling word");
      if (/\band\s*·/.test(value)) issues.push("contains and ·");
      if (value.length < 12) issues.push("shorter than 12 characters");
      return issues;
    };

    for (const species of SPECIES_CATALOG) {
      const fields = [
        ["trait", specimenEcologicalTrait(species)],
        ["hint", habitatElevationHint(species)],
        ["biome", species.fieldNote.biome],
        ["climate", species.fieldNote.climate],
        ["habitat", species.fieldNote.habitat],
        ["hook", species.fieldHook],
      ] as const;
      for (const [label, text] of fields) {
        expect(fragmentIssues(text), `${species.id} ${label}: ${text}`).toEqual([]);
      }
    }
  });

  it("replaces placeholder elevations, duplicated stories, and repeated Why Here openings", () => {
    for (const species of SPECIES_CATALOG) {
      expect(species.fieldNote.elevation, species.id).not.toMatch(/Lowland to regional strongholds|Montane to polar elevations/);
      expect(species.fieldNote.evolutionaryStory, species.id).not.toBe(species.storyTitle);
      expect(species.fieldNote.evolutionaryStory.trim().length, species.id).toBeGreaterThan(24);
      expect(species.fieldNote.body, species.id).not.toBe(species.whyHere);
      expect(species.fieldNote.body.startsWith(species.whyHere), species.id).toBe(false);
    }
  });

  it("standardizes photo credits and serves right-sized card thumbnails", () => {
    for (const species of SPECIES_CATALOG) {
      expect(species.media.photoCredit, species.id).toMatch(/^[^·]+ · [^·]+ · (Wikimedia Commons|iNaturalist)$/);
      expect(species.media.photoCredit, species.id).not.toMatch(/\(c\)|some rights reserved|uploaded by|\.(jpe?g|png|webp)/i);
      expect(species.media.photoLicense, species.id).toBe("");
      expect(species.media.photoThumbUrl, species.id).not.toMatch(/\/330px-|small\.(jpe?g|png)/i);
      if (/inaturalist/.test(species.media.photoUrl)) {
        expect(species.media.photoThumbUrl, species.id).toMatch(/medium\.(jpe?g|png)/i);
        expect(species.media.photoUrl, species.id).toMatch(/large\.(jpe?g|png)/i);
      } else {
        expect(species.media.photoThumbUrl, species.id).toMatch(/\/960px-/);
        expect(species.media.photoUrl, species.id).not.toMatch(/\/960px-/);
      }
    }
  });

  it("keeps species photos attributed, framed, and free of cropped zoo stand-ins", () => {
    const banned = /Ueno_Zoo|melbourne_zoo|Singapore_Zoo|Hexaprotodon_liberiensis%22_adult_male|Red_kangaroo_-_melbourne/i;
    for (const species of SPECIES_CATALOG) {
      expect(species.media.photoUrl, species.id).not.toMatch(banned);
      expect(species.media.photoThumbUrl, species.id).not.toMatch(banned);
      expect(PHOTO_FRAMING[species.id], species.id).toBeTruthy();
      expect(species.media.photoCredit.split(" · "), species.id).toHaveLength(3);
      const framing = photoFramingFor(species.id);
      const dossierFit = photoFitForPlate(species.id, 362, 445);
      const mismatch = photoMismatch(photoAspect(framing), 362 / 445);
      if (mismatch > PHOTO_FIT_MISMATCH) {
        expect(dossierFit, species.id).toBe("contain");
      }
    }
    expect(SPECIES_CATALOG.find((species) => species.id === "shoebill")?.media.photoCredit).toBe(
      "Jean-Paul Boerekamps · CC0 · iNaturalist",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "pygmy-hippopotamus")?.media.photoCredit).toBe(
      "Raimond Spekking · CC BY-SA 4.0 · Wikimedia Commons",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "red-kangaroo")?.media.photoCredit).toBe(
      "Lachlan Copeland · CC BY-SA · iNaturalist",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "rhinoceros-hornbill")?.media.photoCredit).toBe(
      "Michel C · CC BY · iNaturalist",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "toco-toucan")?.media.photoCredit).toBe(
      "Paulo Mascaretti · CC0 · iNaturalist",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "tasmanian-devil")?.media.photoCredit).toBe(
      "Yoav Daniel Bar-Ness · CC BY · iNaturalist",
    );
    expect(SPECIES_CATALOG.find((species) => species.id === "maned-wolf")?.media.photoCredit).toBe(
      "Max Raffi · CC BY-SA 4.0 · Wikimedia Commons",
    );
    for (const id of ["shoebill", "red-kangaroo", "rhinoceros-hornbill", "toco-toucan", "tasmanian-devil"]) {
      expect(photoFitForPlate(id, 362, 445), id).toBe("cover");
    }
    expect(photoFitForPlate("pygmy-hippopotamus", 362, 445)).toBe("contain");
    expect(photoFitForPlate("maned-wolf", 362, 445)).toBe("contain");
  });

  it("keeps audited ranges, realms, and taxonomy from leaking the wrong place", () => {
    expect(pointInPolygon({ lng: 23, lat: 0 }, SPECIES_CATALOG.find((species) => species.id === "secretarybird")!.range)).toBe(false);
    expect(pointInPolygon({ lng: 23, lat: 0 }, SPECIES_CATALOG.find((species) => species.id === "african-baobab")!.range)).toBe(false);
    expect(pointInPolygon({ lng: 123, lat: 23 }, SPECIES_CATALOG.find((species) => species.id === "coconut-crab")!.range)).toBe(false);
    expect(pointInPolygon({ lng: -6, lat: 33 }, SPECIES_CATALOG.find((species) => species.id === "spanish-imperial-eagle")!.range)).toBe(false);
    expect(SPECIES_CATALOG.find((species) => species.id === "galapagos-penguin")!.realm).toBe("Oceanic");
    expect(SPECIES_CATALOG.find((species) => species.id === "wandering-albatross")!.conservation).toBe("Vulnerable");
    expect(SPECIES_CATALOG.find((species) => species.id === "olm")!.conservation).toBe("Vulnerable");
    expect(SPECIES_CATALOG.find((species) => species.id === "kakapo")!.binomial).toBe("Strigops habroptila");
    expect(SPECIES_CATALOG.find((species) => species.id === "galapagos-tortoise")!.binomial).toBe("Chelonoidis niger complex");
  });

  it("builds fair Daily 5 puzzles across 30 consecutive dates", () => {
    let date = "2026-12-27";
    for (let i = 0; i < 30; i += 1) {
      for (const mode of ["daily", "birds"] as const) {
        const puzzle = buildDailyPuzzle(SPECIES_CATALOG, date, mode);
        const ids = puzzle.rounds.map((round) => round.speciesId);
        const species = ids.map((id) => SPECIES_CATALOG.find((entry) => entry.id === id)!);
        const difficulties = puzzle.rounds.map((round) => round.difficulty);
        expect(new Set(ids).size, `${mode} ${date} unique`).toBe(5);
        expect(difficulties.every((tier, index) => index === 0 || tier >= difficulties[index - 1]!)).toBe(true);
        expect(new Set(species.map((entry) => entry.realm)).size, `${mode} ${date} realms`).toBeGreaterThanOrEqual(3);
        if (mode === "daily") {
          expect(
            ids.every((id) => Boolean(SPECIMEN_MODELS[id] || SPECIES_CATALOG.find((entry) => entry.id === id)?.media.cutoutUrl)),
            `${date} daily illustrated`,
          ).toBe(true);
        }
        if (mode === "birds") {
          expect(species.every((entry) => hasBirdModeRecording(entry.id)), `${date} birds mp3`).toBe(true);
        }
      }
      date = addDays(date, 1);
    }
  });
});
