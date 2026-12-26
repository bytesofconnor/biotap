"use client";

import { useSyncExternalStore } from "react";
import { ComingSoonBadge } from "@/components/ComingSoonBadge";

const DISMISS_KEY = "biotap:v1:googlePromptDismissed";

function subscribeDismissed(listener: () => void): () => void {
  window.addEventListener("biotap-storage", listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener("biotap-storage", listener);
    window.removeEventListener("storage", listener);
  };
}

function readDismissed(): boolean {
  return window.localStorage.getItem(DISMISS_KEY) === "1";
}

export function GoogleSignInCard({
  compact = false,
  parked = false,
}: {
  compact?: boolean;
  parked?: boolean;
}) {
  const dismissed = useSyncExternalStore(subscribeDismissed, readDismissed, () => false);

  if (!parked && dismissed) return null;

  return (
    <aside
      className={`coming-soon-card rounded-2xl ${compact ? "p-3" : "p-4"}`}
      data-testid="google-signin-coming-soon"
      aria-labelledby="google-signin-title"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p id="google-signin-title" className="min-w-0 flex-1 text-sm font-medium leading-relaxed text-[var(--ink-primary)]">
          Carry your streak and Field Atlas across devices
        </p>
        <ComingSoonBadge />
      </div>
      <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        Google sign-in will keep that notebook with you on another phone or computer. Until then, your
        progress stays safe on this device.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="coming-soon-action inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold"
        >
          Continue with Google
        </button>
        {parked ? null : (
          <button
            type="button"
            onClick={() => {
              window.localStorage.setItem(DISMISS_KEY, "1");
              window.dispatchEvent(new Event("biotap-storage"));
            }}
            className="btn-ghost inline-flex min-h-11 cursor-pointer items-center whitespace-nowrap rounded-full px-4 py-2 text-sm"
          >
            Not now
          </button>
        )}
      </div>
    </aside>
  );
}
