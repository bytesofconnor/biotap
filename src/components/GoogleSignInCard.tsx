"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth } from "convex/react";
import { useState, useSyncExternalStore } from "react";
import { convexConfigured } from "@/lib/storage";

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

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden className="shrink-0">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.71H.96v2.33A9 9 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.97 10.71A5.41 5.41 0 0 1 3.68 9c0-.6.1-1.17.29-1.71V4.96H.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.04l3.01-2.33z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.96l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"
      />
    </svg>
  );
}

function SignInShell({
  compact,
  parked,
  live,
  pending,
  error,
  onContinue,
}: {
  compact: boolean;
  parked: boolean;
  live: boolean;
  pending: boolean;
  error: string | null;
  onContinue: () => void;
}) {
  return (
    <aside
      className={`coming-soon-card rounded-2xl ${compact ? "p-3" : "p-4"}`}
      data-testid="google-signin-card"
      aria-labelledby="google-signin-title"
    >
      <p id="google-signin-title" className="min-w-0 text-sm font-medium leading-relaxed text-[var(--ink-primary)]">
        Carry your streak and Field Atlas across devices
      </p>
      <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        {live
          ? "Continue with Google to keep that notebook with you on another phone or computer. Guest play stays open either way."
          : "Google sign-in needs a live connection. Until then, your progress stays safe on this device."}
      </p>
      {error ? (
        <p className="mt-2 text-sm text-[var(--accent-brass)]" role="status">
          {error}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onContinue}
          disabled={!live || pending}
          aria-disabled={!live || pending}
          className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${
            live ? "btn-primary cursor-pointer" : "coming-soon-action cursor-not-allowed"
          }`}
        >
          <GoogleMark />
          {pending ? "Opening Google…" : "Continue with Google"}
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

function LiveGoogleSignInCard({ compact, parked }: { compact: boolean; parked: boolean }) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { signIn } = useAuthActions();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isAuthenticated) return null;

  return (
    <SignInShell
      compact={compact}
      parked={parked}
      live
      pending={pending || isLoading}
      error={error}
      onContinue={() => {
        setPending(true);
        setError(null);
        void signIn("google", { redirectTo: "/profile" }).catch(() => {
          setPending(false);
          setError("Google sign-in could not start. Your progress is still safe on this device.");
        });
      }}
    />
  );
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
  if (!convexConfigured()) {
    return (
      <SignInShell
        compact={compact}
        parked={parked}
        live={false}
        pending={false}
        error={null}
        onContinue={() => undefined}
      />
    );
  }
  return <LiveGoogleSignInCard compact={compact} parked={parked} />;
}
