import { convexConfigured, getPlayerKey } from "@/lib/storage";
import { loadFieldDossier } from "@/lib/fieldDossier";
import {
  DuplicateGroupNameError,
  archiveLocalGroup,
  createLocalGroup,
  findLocalGroup,
  joinLocalGroup,
  leaveLocalGroup,
  loadLocalGroups,
  removeLocalMember,
  replaceLocalGroups,
  rotateLocalInvite,
  transferLocalOwnership,
  updateLocalGroup,
  upsertLocalGroup,
  type LocalGroup,
} from "@/lib/localGroups";

export type RemoteGroup = {
  groupId: string;
  name: string;
  inviteCode: string;
  description: string;
  emblem: string;
  ownerPlayerKey: string;
  maxMembers: number;
  createdAt: string;
  updatedAt: string | null;
  archivedAt: string | null;
  members: Array<{
    playerKey: string;
    displayName: string;
    role: "owner" | "member";
    joinedAt: string;
    avatarEmblem: string | null;
    avatarColor: string | null;
    score: number | null;
  }>;
};

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function online(): boolean {
  return typeof navigator === "undefined" ? true : navigator.onLine !== false;
}

function remoteReady(): boolean {
  return convexConfigured() && online();
}

function fromRemote(group: RemoteGroup): LocalGroup {
  return {
    id: group.groupId,
    name: group.name,
    inviteCode: group.inviteCode,
    ownerId: group.ownerPlayerKey,
    ownerPlayerKey: group.ownerPlayerKey,
    description: group.description,
    emblem: group.emblem,
    maxMembers: 20,
    createdAt: group.createdAt,
    updatedAt: group.updatedAt ?? undefined,
    members: group.members.map((member) => ({
      userId: member.playerKey,
      playerKey: member.playerKey,
      displayName: member.displayName,
      role: member.role,
      joinedAt: member.joinedAt,
      avatarEmblem: member.avatarEmblem ?? undefined,
      avatarColor: member.avatarColor ?? undefined,
      score: member.score,
    })),
  };
}

async function readError(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error || fallback;
  } catch {
    return fallback;
  }
}

async function postGroups(action: string, payload: Record<string, unknown>): Promise<Record<string, unknown>> {
  const response = await fetch("/api/biotap/groups", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...payload }),
  });
  if (!response.ok) {
    throw new Error(await readError(response, "Could not update this group."));
  }
  return (await response.json()) as Record<string, unknown>;
}

export async function refreshRemoteGroups(): Promise<LocalGroup[]> {
  if (!remoteReady()) return loadLocalGroups();
  const playerKey = getPlayerKey();
  const response = await fetch(
    `/api/biotap/groups?playerKey=${encodeURIComponent(playerKey)}&dateKey=${todayKey()}`,
  );
  if (!response.ok) return loadLocalGroups();
  const body = (await response.json()) as { mode?: string; groups?: RemoteGroup[] };
  if (body.mode !== "convex" || !body.groups) return loadLocalGroups();
  const remote = body.groups.map(fromRemote);
  const remoteCodes = new Set(remote.map((group) => group.inviteCode));
  const localOnly = loadLocalGroups().filter((group) => !remoteCodes.has(group.inviteCode) && group.id.startsWith("group-"));
  replaceLocalGroups([...remote, ...localOnly]);
  return loadLocalGroups();
}

export async function fetchRemoteGroup(code: string): Promise<LocalGroup | null> {
  if (!remoteReady()) return findLocalGroup(code) ?? null;
  const response = await fetch(
    `/api/biotap/groups?code=${encodeURIComponent(code)}&dateKey=${todayKey()}`,
  );
  if (!response.ok) return findLocalGroup(code) ?? null;
  const body = (await response.json()) as { mode?: string; group?: RemoteGroup | null };
  if (body.mode !== "convex") return findLocalGroup(code) ?? null;
  if (!body.group) return findLocalGroup(code) ?? null;
  return upsertLocalGroup(fromRemote(body.group));
}

export async function createGroupEverywhere(
  name: string,
  extras?: { description?: string; emblem?: string },
): Promise<LocalGroup> {
  const dossier = loadFieldDossier();
  if (remoteReady()) {
    try {
      const body = await postGroups("create", {
        playerKey: getPlayerKey(),
        displayName: dossier.displayName,
        name,
        description: extras?.description,
        emblem: extras?.emblem,
        avatarEmblem: dossier.avatarEmblem,
        avatarColor: dossier.avatarColor,
      });
      const inviteCode = String(body.inviteCode ?? "");
      const remote = await fetchRemoteGroup(inviteCode);
      if (remote) return remote;
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "";
      if (message.includes("already exists")) {
        const existing = loadLocalGroups().find((group) => group.name.toLowerCase() === name.trim().toLowerCase());
        if (existing) throw new DuplicateGroupNameError(existing);
        throw caught;
      }
    }
  }
  return createLocalGroup(name, dossier.displayName, extras);
}

export async function joinGroupEverywhere(code: string): Promise<LocalGroup> {
  const dossier = loadFieldDossier();
  if (remoteReady()) {
    try {
      const body = await postGroups("join", {
        inviteCode: code,
        playerKey: getPlayerKey(),
        displayName: dossier.displayName,
        avatarEmblem: dossier.avatarEmblem,
        avatarColor: dossier.avatarColor,
      });
      const inviteCode = String(body.inviteCode ?? code);
      const remote = await fetchRemoteGroup(inviteCode);
      if (remote) return remote;
    } catch (caught) {
      if (caught instanceof Error && !caught.message.includes("online")) {
        try {
          return joinLocalGroup(code, dossier.displayName);
        } catch {
          throw caught;
        }
      }
    }
  }
  return joinLocalGroup(code, dossier.displayName);
}

async function mutateThenRefresh(
  action: string,
  code: string,
  extra: Record<string, unknown>,
  local: () => LocalGroup | { archived: boolean } | void,
): Promise<LocalGroup | { archived: boolean } | void> {
  if (remoteReady()) {
    try {
      const body = await postGroups(action, {
        inviteCode: code,
        playerKey: getPlayerKey(),
        ...extra,
      });
      if (action === "leave" || action === "archive") {
        const localGroup = findLocalGroup(code);
        if (localGroup) {
          replaceLocalGroups(loadLocalGroups().filter((group) => group.id !== localGroup.id && group.inviteCode !== code));
        }
        if (action === "leave") return { archived: Boolean(body.archived) };
        return;
      }
      const nextCode = typeof body.inviteCode === "string" ? body.inviteCode : code;
      return (await fetchRemoteGroup(nextCode)) ?? local();
    } catch {
      return local();
    }
  }
  return local();
}

export async function updateGroupEverywhere(
  code: string,
  patch: { name?: string; description?: string; emblem?: string },
): Promise<LocalGroup> {
  const result = await mutateThenRefresh("update", code, patch, () => updateLocalGroup(code, patch));
  return (result as LocalGroup) ?? updateLocalGroup(code, patch);
}

export async function rotateInviteEverywhere(code: string): Promise<LocalGroup> {
  const result = await mutateThenRefresh("rotate", code, {}, () => rotateLocalInvite(code));
  return (result as LocalGroup) ?? rotateLocalInvite(code);
}

export async function removeMemberEverywhere(code: string, memberPlayerKey: string): Promise<LocalGroup> {
  const result = await mutateThenRefresh("remove", code, { memberPlayerKey }, () =>
    removeLocalMember(code, memberPlayerKey),
  );
  return (result as LocalGroup) ?? removeLocalMember(code, memberPlayerKey);
}

export async function transferOwnershipEverywhere(code: string, nextOwnerPlayerKey: string): Promise<LocalGroup> {
  const result = await mutateThenRefresh("transfer", code, { nextOwnerPlayerKey }, () =>
    transferLocalOwnership(code, nextOwnerPlayerKey),
  );
  return (result as LocalGroup) ?? transferLocalOwnership(code, nextOwnerPlayerKey);
}

export async function leaveGroupEverywhere(code: string): Promise<{ archived: boolean }> {
  const result = await mutateThenRefresh("leave", code, {}, () => leaveLocalGroup(code));
  return (result as { archived: boolean }) ?? leaveLocalGroup(code);
}

export async function archiveGroupEverywhere(code: string): Promise<void> {
  await mutateThenRefresh("archive", code, {}, () => archiveLocalGroup(code));
}
