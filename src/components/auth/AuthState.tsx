"use client";

import { useConvexAuth } from "convex/react";
import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import { readE2eAuthOverride, subscribeE2eAuthOverride, type AuthViewState } from "@/lib/e2eAuth";

const DEFAULT_AUTH: AuthViewState = { isLoading: false, isAuthenticated: false };

const AuthViewContext = createContext<AuthViewState>(DEFAULT_AUTH);

function useE2eAuthOverride(): AuthViewState | null {
  return useSyncExternalStore(subscribeE2eAuthOverride, readE2eAuthOverride, () => null);
}

export function AuthViewProvider({
  value,
  children,
}: {
  value: AuthViewState;
  children: ReactNode;
}) {
  return <AuthViewContext.Provider value={value}>{children}</AuthViewContext.Provider>;
}

export function LiveAuthState({ children }: { children: ReactNode }) {
  const e2e = useE2eAuthOverride();
  const live = useConvexAuth();
  const value = e2e ?? { isLoading: live.isLoading, isAuthenticated: live.isAuthenticated };
  return <AuthViewContext.Provider value={value}>{children}</AuthViewContext.Provider>;
}

export function LocalAuthState({ children }: { children: ReactNode }) {
  const e2e = useE2eAuthOverride();
  return <AuthViewContext.Provider value={e2e ?? DEFAULT_AUTH}>{children}</AuthViewContext.Provider>;
}

export function useAuthView(): AuthViewState {
  return useContext(AuthViewContext);
}

export function useSignedIn(): boolean {
  return useAuthView().isAuthenticated;
}

/** Guest sign-in chrome is shown only after auth has finished hydrating. */
export function useShowGuestSignIn(): boolean {
  const { isLoading, isAuthenticated } = useAuthView();
  return !isLoading && !isAuthenticated;
}
