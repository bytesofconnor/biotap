"use client";

import { useState, useSyncExternalStore } from "react";
import { convexConfigured } from "@/lib/storage";

const DISMISS_KEY = "biotap:v1:googlePromptDismissed";

export function googleAuthConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);
}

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

export function GoogleSignInCard({ compact = false }: { compact?: boolean }) {
  const dismissed = useSyncExternalStore(subscribeDismissed, readDismissed, () => false);
  const [note, setNote] = useState<string | null>(null);

  if (dismissed) return null;

  const continueWithGoogle = () => {
    if (!convexConfigured() || !googleAuthConfigured()) {
      setNote("Preview mode keeps your streak on this device. Google sync starts once Convex and Google OAuth are configured.");
      return;
    }
    const redirect = `${window.location.origin}/groups`;
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", clientId ?? "");
    url.searchParams.set("redirect_uri", redirect);
    url.searchParams.set("response_type", "token");
    url.searchParams.set("scope", "openid email profile");
    window.location.assign(url.toString());
  };

  return (
    <aside className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] ${compact ? "p-3" : "p-4"}`}>
      <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
        Save your streak & Field Atlas across devices — Continue with Google
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={continueWithGoogle}
          className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
        >
          Continue with Google
        </button>
        <button
          type="button"
          onClick={() => {
            window.localStorage.setItem(DISMISS_KEY, "1");
            window.dispatchEvent(new Event("biotap-storage"));
          }}
          className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full border border-white/15 px-4 py-2 text-sm"
        >
          Not now
        </button>
      </div>
      {note && <p className="mt-2 text-xs text-[var(--ink-muted)]">{note}</p>}
    </aside>
  );
}
