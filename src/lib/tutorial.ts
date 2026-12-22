export const TUTORIAL_KEY = "biotap:v1:tutorialDone";
export const TUTORIAL_SPECIES_ID = "marine-iguana";

export function isTutorialDone(): boolean {
  if (typeof window === "undefined" || typeof window.localStorage === "undefined") return true;
  return window.localStorage.getItem(TUTORIAL_KEY) === "1";
}

export function markTutorialDone(): void {
  if (typeof window === "undefined" || typeof window.localStorage === "undefined") return;
  window.localStorage.setItem(TUTORIAL_KEY, "1");
}
