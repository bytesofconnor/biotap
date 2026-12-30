"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SignOutTransition } from "@/components/auth/SignOutTransition";
import {
  SIGN_OUT_EVENT,
  clearAccountScopedLocalState,
  clearConvexAuthBrowserState,
} from "@/lib/authSession";
import { convexConfigured } from "@/lib/storage";

type SignOutContextValue = {
  signingOut: boolean;
  requestSignOut: () => void;
};

const SignOutContext = createContext<SignOutContextValue>({
  signingOut: false,
  requestSignOut: () => undefined,
});

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function finishSignedOutLanding() {
  clearAccountScopedLocalState();
  clearConvexAuthBrowserState();
  // Full document load is required so Convex Auth Next.js serverState cannot
  // revive the previous session from the original RSC payload.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/");
}

function LiveSignOutProvider({ children }: { children: ReactNode }) {
  const { signOut } = useAuthActions();
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const busyRef = useRef(false);

  const runSignOut = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setVisible(true);
    setClosing(false);
    const reduced = prefersReducedMotion();
    const firstBeat = reduced ? 140 : 300;
    try {
      await Promise.all([signOut().catch(() => undefined), wait(firstBeat)]);
      setClosing(true);
      await wait(reduced ? 80 : 120);
      await finishSignedOutLanding();
    } catch {
      await finishSignedOutLanding();
    }
  }, [signOut]);

  useEffect(() => {
    const onRequest = () => {
      void runSignOut();
    };
    window.addEventListener(SIGN_OUT_EVENT, onRequest);
    return () => window.removeEventListener(SIGN_OUT_EVENT, onRequest);
  }, [runSignOut]);

  const value = useMemo(
    () => ({
      signingOut: visible,
      requestSignOut: () => {
        void runSignOut();
      },
    }),
    [runSignOut, visible],
  );

  return (
    <SignOutContext.Provider value={value}>
      {children}
      <SignOutTransition visible={visible} closing={closing} />
    </SignOutContext.Provider>
  );
}

function LocalSignOutProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const busyRef = useRef(false);

  const runSignOut = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setVisible(true);
    const reduced = prefersReducedMotion();
    await wait(reduced ? 140 : 300);
    setClosing(true);
    await wait(reduced ? 80 : 120);
    await finishSignedOutLanding();
  }, []);

  useEffect(() => {
    const onRequest = () => {
      void runSignOut();
    };
    window.addEventListener(SIGN_OUT_EVENT, onRequest);
    return () => window.removeEventListener(SIGN_OUT_EVENT, onRequest);
  }, [runSignOut]);

  const value = useMemo(
    () => ({
      signingOut: visible,
      requestSignOut: () => {
        void runSignOut();
      },
    }),
    [runSignOut, visible],
  );

  return (
    <SignOutContext.Provider value={value}>
      {children}
      <SignOutTransition visible={visible} closing={closing} />
    </SignOutContext.Provider>
  );
}

export function SignOutProvider({ children }: { children: ReactNode }) {
  if (!convexConfigured()) return <LocalSignOutProvider>{children}</LocalSignOutProvider>;
  return <LiveSignOutProvider>{children}</LiveSignOutProvider>;
}

export function useSignOut(): SignOutContextValue {
  return useContext(SignOutContext);
}
