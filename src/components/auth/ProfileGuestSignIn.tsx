"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useState } from "react";
import { convexConfigured } from "@/lib/storage";

function LiveProfileGuestSignIn() {
  const { signIn } = useAuthActions();
  const [pending, setPending] = useState(false);

  return (
    <button
      type="button"
      data-testid="profile-guest-sign-in"
      disabled={pending}
      onClick={() => {
        setPending(true);
        void signIn("google", { redirectTo: "/profile" }).catch(() => setPending(false));
      }}
      className="btn-primary mt-2 inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
    >
      {pending ? "Opening Google…" : "Sign in with Google"}
    </button>
  );
}

export function ProfileGuestSignIn() {
  if (!convexConfigured()) {
    return (
      <a
        href="#account-data-panel"
        data-testid="profile-guest-sign-in"
        className="btn-primary mt-2 inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
      >
        Sign in with Google
      </a>
    );
  }
  return <LiveProfileGuestSignIn />;
}
