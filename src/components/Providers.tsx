"use client";

import { ConvexAuthNextjsProvider } from "@convex-dev/auth/nextjs";
import { ConvexReactClient } from "convex/react";
import { useMemo, type ReactNode } from "react";
import { CloudSyncBootstrap } from "@/components/CloudSyncBootstrap";
import { LifeListSync } from "@/components/cards/LifeListSync";

export function Providers({ children }: { children: ReactNode }) {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  const client = useMemo(() => (url ? new ConvexReactClient(url) : null), [url]);
  if (!client) return children;
  return (
    <ConvexAuthNextjsProvider client={client}>
      <CloudSyncBootstrap />
      <LifeListSync />
      {children}
    </ConvexAuthNextjsProvider>
  );
}
