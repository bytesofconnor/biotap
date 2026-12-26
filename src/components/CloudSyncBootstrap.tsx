"use client";

import { useConvexAuth, useQuery } from "convex/react";
import { useEffect } from "react";
import { api } from "../../convex/_generated/api";
import { applyCloudSnapshot } from "@/lib/cloudSync";

export function CloudSyncBootstrap() {
  const { isAuthenticated } = useConvexAuth();
  const snapshot = useQuery(api.users.cloudSnapshot, isAuthenticated ? {} : "skip");

  useEffect(() => {
    if (!snapshot) return;
    applyCloudSnapshot(snapshot);
  }, [snapshot]);

  return null;
}
