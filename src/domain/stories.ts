import { selectIllustratedFieldStories } from "./illustratedSchedule";
import type { RunResult, Species } from "./types";

export function selectDailyFieldStories(catalog: Species[], date: string): Species[] {
  return selectIllustratedFieldStories(catalog, date);
}

export type LockedStoryCard = {
  kind: "locked";
  roundNumber: number;
  title: string;
  photoUrl: null;
  speciesId: null;
  commonName: null;
};

export type RevealedStoryCard = {
  kind: "revealed";
  roundNumber: number;
  title: string;
  photoUrl: string;
  speciesId: string;
  commonName: string;
};

export type StoryCard = LockedStoryCard | RevealedStoryCard;

export function storiesUnlocked(run: RunResult | undefined): boolean {
  return Boolean(run && run.guesses.length >= 5);
}

export function storyCardForRound(
  species: Species,
  roundIndex: number,
  unlocked: boolean,
): StoryCard {
  if (!unlocked) {
    return {
      kind: "locked",
      roundNumber: roundIndex + 1,
      title: species.storyTitle,
      photoUrl: null,
      speciesId: null,
      commonName: null,
    };
  }
  return {
    kind: "revealed",
    roundNumber: roundIndex + 1,
    title: species.storyTitle,
    photoUrl: species.media.photoThumbUrl,
    speciesId: species.id,
    commonName: species.commonName,
  };
}

export function lockedStoryLeaksIdentity(card: StoryCard, species: Species): boolean {
  if (card.kind !== "locked") return false;
  if (card.photoUrl) return true;
  if (card.speciesId) return true;
  if (card.commonName) return true;
  const haystack = `${card.title}`.toLowerCase();
  return haystack.includes(species.commonName.toLowerCase());
}
