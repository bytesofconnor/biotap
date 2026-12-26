import type { FieldDossier } from "@/domain/fieldDossier";
import { sanitizeFieldDossier } from "@/domain/fieldDossier";
import { loadFieldDossier, saveFieldDossier } from "@/lib/fieldDossier";
import { syncLocalMemberIdentity } from "@/lib/localGroups";
import { convexConfigured, getPlayerKey } from "@/lib/storage";

function remoteReady(): boolean {
  return convexConfigured() && (typeof navigator === "undefined" || navigator.onLine !== false);
}

export async function pullRemoteProfile(): Promise<FieldDossier> {
  const local = loadFieldDossier();
  if (!remoteReady()) return local;
  try {
    const response = await fetch(`/api/biotap/profile?playerKey=${encodeURIComponent(getPlayerKey())}`);
    if (!response.ok) return local;
    const body = (await response.json()) as { mode?: string; profile?: Partial<FieldDossier> | null };
    if (body.mode !== "convex" || !body.profile) return local;
    return saveFieldDossier(sanitizeFieldDossier({ ...local, ...body.profile }));
  } catch {
    return local;
  }
}

export async function saveProfileEverywhere(patch: Partial<FieldDossier>): Promise<FieldDossier> {
  const next = saveFieldDossier(patch);
  syncLocalMemberIdentity(next.displayName, next.avatarEmblem, next.avatarColor);
  if (!remoteReady()) return next;
  try {
    await fetch("/api/biotap/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerKey: getPlayerKey(), ...next }),
    });
  } catch {
    // Keep the local Field Dossier if the live notebook is unreachable.
  }
  return next;
}

export async function deleteRemoteProfile(): Promise<void> {
  if (!remoteReady()) return;
  try {
    await fetch("/api/biotap/profile", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerKey: getPlayerKey() }),
    });
  } catch {
    // Local reset still proceeds if the live notebook is unreachable.
  }
}
