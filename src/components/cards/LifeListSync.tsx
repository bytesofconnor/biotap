"use client";

import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useCallback, useEffect, useRef } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import {
  loadLifeList,
  mergeLifeListMaps,
  replaceLifeList,
  subscribeLifeList,
  upsertLifeListEntry,
  type LifeListEntry,
  type LifeListMap,
} from "@/lib/lifeList";
import { convexConfigured } from "@/lib/storage";

type RemoteRow = {
  speciesSlug: string;
  commonName: string;
  scientificName: string;
  sightingType: "wild" | "zoo";
  sightedDate?: string;
  location?: string;
  note?: string;
  photoStorageId?: Id<"_storage">;
  photoUrl: string | null;
  isFieldDiscovery?: boolean;
  taxonomy?: LifeListEntry["taxonomy"];
  updatedAt: number;
};

async function blobFromPhoto(photoDataUrl: string): Promise<Blob> {
  const response = await fetch(photoDataUrl);
  return await response.blob();
}

function remoteMapFromRows(rows: RemoteRow[]): LifeListMap {
  const remoteMap: LifeListMap = {};
  for (const row of rows) {
    remoteMap[row.speciesSlug] = {
      speciesSlug: row.speciesSlug,
      commonName: row.commonName,
      scientificName: row.scientificName,
      sightingType: row.sightingType,
      sightedDate: row.sightedDate,
      location: row.location,
      note: row.note,
      photoDataUrl: row.photoUrl ?? undefined,
      photoStorageId: row.photoStorageId,
      isFieldDiscovery: row.isFieldDiscovery,
      taxonomy: row.taxonomy,
      updatedAt: row.updatedAt,
    };
  }
  return remoteMap;
}

function asStorageId(value: string | undefined): Id<"_storage"> | undefined {
  return value ? (value as Id<"_storage">) : undefined;
}

function LiveLifeListSync() {
  const { isAuthenticated } = useConvexAuth();
  const remote = useQuery(api.lifeList.listMine, isAuthenticated ? {} : "skip");
  const upsert = useMutation(api.lifeList.upsertSighting);
  const remove = useMutation(api.lifeList.removeSighting);
  const generatePhotoUploadUrl = useMutation(api.lifeList.generatePhotoUploadUrl);
  const knownSlugs = useRef<Set<string>>(new Set());
  const primed = useRef(false);
  const pushing = useRef(false);

  const uploadPhotoIfNeeded = useCallback(
    async (entry: LifeListEntry): Promise<string | undefined> => {
      if (!entry.photoDataUrl?.startsWith("data:image/")) return entry.photoStorageId;
      if (entry.photoStorageId) return entry.photoStorageId;
      try {
        const blob = await blobFromPhoto(entry.photoDataUrl);
        const postUrl = await generatePhotoUploadUrl();
        const uploaded = await fetch(postUrl, {
          method: "POST",
          headers: { "Content-Type": blob.type || "image/webp" },
          body: blob,
        });
        const payload = (await uploaded.json()) as { storageId?: string };
        if (!payload.storageId) return entry.photoStorageId;
        upsertLifeListEntry({ ...entry, photoStorageId: payload.storageId, updatedAt: entry.updatedAt });
        return payload.storageId;
      } catch {
        return entry.photoStorageId;
      }
    },
    [generatePhotoUploadUrl],
  );

  const pushEntry = useCallback(
    async (entry: LifeListEntry) => {
      const photoStorageId = await uploadPhotoIfNeeded(entry);
      await upsert({
        speciesSlug: entry.speciesSlug,
        commonName: entry.commonName,
        scientificName: entry.scientificName,
        sightingType: entry.sightingType,
        sightedDate: entry.sightedDate,
        location: entry.location,
        note: entry.note,
        photoStorageId: asStorageId(photoStorageId),
        isFieldDiscovery: entry.isFieldDiscovery,
        taxonomy: entry.taxonomy,
        updatedAt: entry.updatedAt,
      }).catch(() => undefined);
    },
    [uploadPhotoIfNeeded, upsert],
  );

  useEffect(() => {
    if (!isAuthenticated || !remote) return;
    const remoteMap = remoteMapFromRows(remote);
    const local = loadLifeList();
    const merged = mergeLifeListMaps(local, remoteMap);
    replaceLifeList(merged);
    knownSlugs.current = new Set(Object.keys(merged));
    primed.current = true;

    void (async () => {
      if (pushing.current) return;
      pushing.current = true;
      try {
        for (const entry of Object.values(loadLifeList())) {
          const match = remoteMap[entry.speciesSlug];
          const needsPhotoUpload = Boolean(entry.photoDataUrl?.startsWith("data:image/") && !entry.photoStorageId);
          if (match && match.updatedAt >= entry.updatedAt && !needsPhotoUpload) continue;
          await pushEntry(entry);
        }
        knownSlugs.current = new Set(Object.keys(loadLifeList()));
      } finally {
        pushing.current = false;
      }
    })();
  }, [isAuthenticated, pushEntry, remote]);

  useEffect(() => {
    if (!isAuthenticated) return;
    return subscribeLifeList(() => {
      if (!primed.current || pushing.current) return;
      const current = loadLifeList();
      const removed = [...knownSlugs.current].filter((slug) => !current[slug]);
      void (async () => {
        pushing.current = true;
        try {
          for (const slug of removed) {
            await remove({ speciesSlug: slug }).catch(() => undefined);
          }
          for (const entry of Object.values(current)) {
            await pushEntry(entry);
          }
          knownSlugs.current = new Set(Object.keys(loadLifeList()));
        } finally {
          pushing.current = false;
        }
      })();
    });
  }, [isAuthenticated, pushEntry, remove]);

  return null;
}

export function LifeListSync() {
  if (!convexConfigured()) return null;
  return <LiveLifeListSync />;
}
