"use client";

import { useConvexAuth, useQuery } from "convex/react";
import { useEffect } from "react";
import { api } from "../../convex/_generated/api";
import { applyAccountDossier, applyCloudSnapshot } from "@/lib/cloudSync";
import { sanitizeFieldDossier } from "@/domain/fieldDossier";

export function CloudSyncBootstrap() {
  const { isAuthenticated } = useConvexAuth();
  const snapshot = useQuery(api.users.cloudSnapshot, isAuthenticated ? {} : "skip");
  const dossier = useQuery(api.users.accountDossier, isAuthenticated ? {} : "skip");

  useEffect(() => {
    if (!snapshot) return;
    applyCloudSnapshot(snapshot);
  }, [snapshot]);

  useEffect(() => {
    if (!dossier) return;
    applyAccountDossier(
      sanitizeFieldDossier({
        displayName: dossier.displayName,
        bio: dossier.bio,
        homeRealm: dossier.homeRealm as never,
        favoriteTaxon: dossier.favoriteTaxon as never,
        avatarEmblem: dossier.avatarEmblem as never,
        avatarColor: dossier.avatarColor as never,
        avatarMode: dossier.avatarMode as never,
        signatureSpeciesId: dossier.signatureSpeciesId,
      }),
    );
  }, [dossier]);

  return null;
}
