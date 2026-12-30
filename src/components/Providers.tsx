"use client";

import { ConvexAuthNextjsProvider } from "@convex-dev/auth/nextjs";
import { ConvexReactClient } from "convex/react";
import { useMemo, type ReactNode } from "react";
import { CloudSyncBootstrap } from "@/components/CloudSyncBootstrap";
import { LifeListSync } from "@/components/cards/LifeListSync";
import { LiveAuthState, LocalAuthState } from "@/components/auth/AuthState";
import { SignOutProvider } from "@/components/auth/SignOutProvider";

export function Providers({ children }: { children: ReactNode }) {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  const client = useMemo(() => (url ? new ConvexReactClient(url) : null), [url]);
  if (!client) {
    return (
      <LocalAuthState>
        <SignOutProvider>{children}</SignOutProvider>
      </LocalAuthState>
    );
  }
  return (
    <ConvexAuthNextjsProvider client={client}>
      <LiveAuthState>
        <CloudSyncBootstrap />
        <LifeListSync />
        <SignOutProvider>{children}</SignOutProvider>
      </LiveAuthState>
    </ConvexAuthNextjsProvider>
  );
}
