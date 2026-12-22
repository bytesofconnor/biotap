import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import { lockedStoryLeaksIdentity, storiesUnlocked, storyCardForRound } from "./stories";
import type { RunResult } from "./types";

const polarBear = SPECIES_CATALOG.find((species) => species.id === "polar-bear")!;

describe("story locking", () => {
  it("keeps locked cards free of photos and species identity", () => {
    const card = storyCardForRound(polarBear, 0, false);
    expect(card.kind).toBe("locked");
    expect(card.photoUrl).toBeNull();
    expect(card.speciesId).toBeNull();
    expect(card.commonName).toBeNull();
    expect(card.title).toBe(polarBear.storyTitle);
    expect(lockedStoryLeaksIdentity(card, polarBear)).toBe(false);
  });

  it("reveals photography only after a completed Daily 5", () => {
    const incomplete = { guesses: [{}, {}, {}, {}] } as unknown as RunResult;
    const complete = { guesses: [{}, {}, {}, {}, {}] } as unknown as RunResult;
    expect(storiesUnlocked(undefined)).toBe(false);
    expect(storiesUnlocked(incomplete)).toBe(false);
    expect(storiesUnlocked(complete)).toBe(true);
    const revealed = storyCardForRound(polarBear, 0, true);
    expect(revealed.kind).toBe("revealed");
    expect(revealed.photoUrl).toBe(polarBear.media.photoThumbUrl);
  });
});
