"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { readOfflineSnapshot, readOnlineServerSnapshot, subscribeOnline } from "@/lib/offline/online";

export function OfflineProvider({ children }: { children: ReactNode }) {
  const offline = useSyncExternalStore(subscribeOnline, readOfflineSnapshot, readOnlineServerSnapshot);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const activateWaitingWorker = (registration: ServiceWorkerRegistration) => {
      registration.waiting?.postMessage("SKIP_WAITING");
    };

    void navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((registration) => {
        activateWaitingWorker(registration);
        registration.addEventListener("updatefound", () => {
          const installing = registration.installing;
          installing?.addEventListener("statechange", () => {
            if (installing.state === "installed") activateWaitingWorker(registration);
          });
        });
        return registration.update().then(() => activateWaitingWorker(registration));
      })
      .catch(() => undefined);
  }, []);

  return (
    <>
      {offline ? (
        <div
          data-testid="offline-flight-pill"
          className="pointer-events-none fixed left-1/2 top-[max(3.6rem,calc(env(safe-area-inset-top)+3.15rem))] z-[80] -translate-x-1/2 rounded-full border border-[#e6a84c]/35 bg-[#09120e]/92 px-3 py-1 text-[11px] tracking-[0.08em] text-[#f3ead7] shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
        >
          Offline · Flight Mode
        </div>
      ) : null}
      {children}
    </>
  );
}
