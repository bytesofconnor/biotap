"use client";

import { useConvexAuth } from "convex/react";
import { createContext, useContext, type ReactNode } from "react";

const SignedInContext = createContext(false);

export function LiveAuthState({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useConvexAuth();
  return <SignedInContext.Provider value={isAuthenticated}>{children}</SignedInContext.Provider>;
}

export function useSignedIn(): boolean {
  return useContext(SignedInContext);
}
