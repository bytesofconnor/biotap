export const EARTH_FORCES_KEY = "biotap.earthForces";

export function readEarthForcesPreference(storage?: Pick<Storage, "getItem"> | null): boolean {
  try {
    const store = storage ?? (typeof localStorage === "undefined" ? null : localStorage);
    return store?.getItem(EARTH_FORCES_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeEarthForcesPreference(on: boolean, storage?: Pick<Storage, "setItem"> | null): void {
  try {
    const store = storage ?? (typeof localStorage === "undefined" ? null : localStorage);
    store?.setItem(EARTH_FORCES_KEY, on ? "1" : "0");
    if (typeof window !== "undefined") window.dispatchEvent(new Event("biotap-earthforces"));
  } catch {
    // Ignore quota or private-mode failures.
  }
}

export function subscribeEarthForces(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("biotap-earthforces", onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener("biotap-earthforces", onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}
