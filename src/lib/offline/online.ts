export function subscribeOnline(listener: () => void): () => void {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

export function readOfflineSnapshot(): boolean {
  return navigator.onLine === false;
}

export function readOnlineServerSnapshot(): boolean {
  return false;
}
