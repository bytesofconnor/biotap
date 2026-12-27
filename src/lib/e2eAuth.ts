export type AuthViewState = {
  isLoading: boolean;
  isAuthenticated: boolean;
};

export const E2E_AUTH_KEY = "biotap:e2e:auth";

const SIGNED_IN: AuthViewState = { isLoading: false, isAuthenticated: true };
const LOADING: AuthViewState = { isLoading: true, isAuthenticated: false };
const GUEST: AuthViewState = { isLoading: false, isAuthenticated: false };

let cachedRaw: string | null | undefined;
let cachedValue: AuthViewState | null = null;

function canUseE2eAuth(): boolean {
  return typeof window !== "undefined" && window.navigator?.webdriver === true;
}

export function readE2eAuthOverride(): AuthViewState | null {
  if (!canUseE2eAuth()) return null;
  const raw = window.localStorage.getItem(E2E_AUTH_KEY);
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  if (raw === "signed-in") cachedValue = SIGNED_IN;
  else if (raw === "loading") cachedValue = LOADING;
  else if (raw === "guest") cachedValue = GUEST;
  else cachedValue = null;
  return cachedValue;
}

export function subscribeE2eAuthOverride(listener: () => void): () => void {
  window.addEventListener("storage", listener);
  window.addEventListener("biotap-storage", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("biotap-storage", listener);
  };
}

export function resetE2eAuthCache(): void {
  cachedRaw = undefined;
  cachedValue = null;
}
