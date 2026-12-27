import { notifyPlayerStore } from "@/lib/player-store";
import { resetLocalGroupsCache } from "@/lib/localGroups";

export const SIGN_OUT_EVENT = "biotap:sign-out";

const KEEP_LOCAL_KEYS = new Set([
  "biotap:v1:settings",
  "biotap:v1:tutorialDone",
  "biotap:v1:googlePromptDismissed",
  "biotap:v1:cousinsRulesSeen",
  "biotap:v1:cousinsPreferPhoto",
  "biotap.flightPackReadyAt",
  "biotap.flightPackCount",
  "biotap.latLines",
  "biotap.earthForces",
  "biotap.specimen.hintSeen",
]);

function isAccountScopedKey(key: string): boolean {
  if (KEEP_LOCAL_KEYS.has(key)) return false;
  return key.startsWith("biotap:") || key.startsWith("biotap.") || key.startsWith("biotap_");
}

const PLAYER_KEY = "biotap:v1:player";

function canUseDom(): boolean {
  return typeof window !== "undefined";
}

export function displayNameContainsTag(displayName: string, tag: string): boolean {
  if (!tag) return false;
  return new RegExp(`#${tag}\\b`, "i").test(displayName);
}

export function formatFieldModeDate(dateKey: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return dateKey;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function fieldModeLabel(mode: "transect" | "connections" | "cousins"): string {
  if (mode === "transect") return "Vertical Transect";
  if (mode === "connections") return "BioConnections";
  return "Relatives or Lookalikes";
}

function mintGuestPlayerKey(): string {
  return `local-${crypto.randomUUID()}`;
}

export function clearConvexAuthBrowserState(): void {
  if (!canUseDom()) return;
  const stores = [window.localStorage, window.sessionStorage];
  for (const store of stores) {
    const keys: string[] = [];
    for (let index = 0; index < store.length; index += 1) {
      const key = store.key(index);
      if (key?.startsWith("__convexAuth")) keys.push(key);
    }
    for (const key of keys) store.removeItem(key);
  }
}

export function clearAccountScopedLocalState(): void {
  if (!canUseDom()) return;

  const localKeys: string[] = [];
  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index);
    if (!key) continue;
    if (isAccountScopedKey(key)) localKeys.push(key);
  }
  for (const key of localKeys) window.localStorage.removeItem(key);

  const sessionKeys: string[] = [];
  for (let index = 0; index < window.sessionStorage.length; index += 1) {
    const key = window.sessionStorage.key(index);
    if (key && isAccountScopedKey(key)) sessionKeys.push(key);
  }
  for (const key of sessionKeys) window.sessionStorage.removeItem(key);

  window.localStorage.setItem(PLAYER_KEY, mintGuestPlayerKey());
  resetLocalGroupsCache();
  notifyPlayerStore();
  window.dispatchEvent(new Event("biotap-storage"));
}

export function requestSignOut(): void {
  if (!canUseDom()) return;
  window.dispatchEvent(new Event(SIGN_OUT_EVENT));
}
