import {
  GROUP_MAX_MEMBERS,
  canJoinGroup,
  generateInviteCode,
  groupNameKey,
  isValidInviteCode,
  normalizeFieldAccent,
  normalizeGroupDescription,
  normalizeGroupEmblem,
  normalizeInviteCode,
  validateGroupDescription,
  validateGroupName,
  type FieldAccent,
  type GroupEmblem,
} from "@/domain/groups";
import { getPlayerKey, loadDisplayName } from "@/lib/storage";
import { loadFieldDossier } from "@/lib/fieldDossier";

const GROUPS_KEY = "biotap:v1:groups";

export type LocalGroupMember = {
  userId: string;
  playerKey?: string;
  displayName: string;
  role: "owner" | "member";
  joinedAt: string;
  avatarEmblem?: string;
  avatarColor?: string;
  score?: number | null;
};

export type LocalGroup = {
  id: string;
  name: string;
  inviteCode: string;
  ownerId: string;
  ownerPlayerKey?: string;
  description?: string;
  emblem?: string;
  archivedAt?: string;
  updatedAt?: string;
  maxMembers: 20;
  createdAt: string;
  members: LocalGroupMember[];
};

export class DuplicateGroupNameError extends Error {
  readonly existing: LocalGroup;

  constructor(existing: LocalGroup) {
    super(`A group named "${existing.name}" already exists.`);
    this.name = "DuplicateGroupNameError";
    this.existing = existing;
  }
}

function canUseDom(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

let cachedGroups: LocalGroup[] | null = null;
export const EMPTY_LOCAL_GROUPS: LocalGroup[] = [];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function recoverLocalGroups(value: unknown): LocalGroup[] {
  if (!Array.isArray(value)) return EMPTY_LOCAL_GROUPS;
  const groups: LocalGroup[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    if (typeof entry.id !== "string" || typeof entry.name !== "string" || typeof entry.inviteCode !== "string") continue;
    if (typeof entry.ownerId !== "string" || typeof entry.createdAt !== "string") continue;
    if (!Array.isArray(entry.members)) continue;
    const members: LocalGroupMember[] = [];
    for (const member of entry.members) {
      if (!isRecord(member)) continue;
      const userId = typeof member.userId === "string" ? member.userId : typeof member.playerKey === "string" ? member.playerKey : "";
      if (!userId || typeof member.displayName !== "string") continue;
      if (member.role !== "owner" && member.role !== "member") continue;
      if (typeof member.joinedAt !== "string") continue;
      members.push({
        userId,
        playerKey: typeof member.playerKey === "string" ? member.playerKey : undefined,
        displayName: member.displayName,
        role: member.role,
        joinedAt: member.joinedAt,
        avatarEmblem: typeof member.avatarEmblem === "string" ? member.avatarEmblem : undefined,
        avatarColor: typeof member.avatarColor === "string" ? member.avatarColor : undefined,
        score: typeof member.score === "number" ? member.score : member.score === null ? null : undefined,
      });
    }
    groups.push({
      id: entry.id,
      name: entry.name,
      inviteCode: entry.inviteCode,
      ownerId: entry.ownerId,
      ownerPlayerKey: typeof entry.ownerPlayerKey === "string" ? entry.ownerPlayerKey : undefined,
      description: typeof entry.description === "string" ? entry.description : undefined,
      emblem: typeof entry.emblem === "string" ? entry.emblem : undefined,
      archivedAt: typeof entry.archivedAt === "string" ? entry.archivedAt : undefined,
      maxMembers: GROUP_MAX_MEMBERS,
      createdAt: entry.createdAt,
      members,
    });
  }
  return groups;
}

export function resetLocalGroupsCache(): void {
  cachedGroups = null;
}

function memberKey(member: LocalGroupMember): string {
  return member.playerKey ?? member.userId;
}

function currentPlayerKey(): string {
  try {
    return getPlayerKey();
  } catch {
    throw new Error("Could not save this group on this device.");
  }
}

function hydrateGroup(group: LocalGroup): LocalGroup {
  const ownerPlayerKey = group.ownerPlayerKey ?? group.ownerId;
  return {
    ...group,
    ownerPlayerKey,
    description: group.description ?? "",
    emblem: normalizeGroupEmblem(group.emblem),
    members: group.members.map((member) => ({
      ...member,
      playerKey: member.playerKey ?? member.userId,
      userId: member.userId || member.playerKey || "",
    })),
  };
}

export function loadLocalGroups(): LocalGroup[] {
  if (!canUseDom()) return EMPTY_LOCAL_GROUPS;
  if (cachedGroups) return cachedGroups;
  try {
    const raw = window.localStorage.getItem(GROUPS_KEY);
    const recovered = raw ? recoverLocalGroups(JSON.parse(raw) as unknown) : EMPTY_LOCAL_GROUPS;
    cachedGroups = recovered.filter((group) => !group.archivedAt).map(hydrateGroup);
    return cachedGroups;
  } catch {
    cachedGroups = EMPTY_LOCAL_GROUPS;
    return cachedGroups;
  }
}

export function saveLocalGroups(groups: LocalGroup[]): void {
  if (!canUseDom()) {
    throw new Error("Could not save this group on this device.");
  }
  const snapshot = groups.map((group) => ({
    ...hydrateGroup(group),
    members: group.members.map((member) => ({ ...member })),
  }));
  try {
    window.localStorage.setItem(GROUPS_KEY, JSON.stringify(snapshot));
  } catch {
    throw new Error("Could not save this group on this device.");
  }
  cachedGroups = snapshot.filter((group) => !group.archivedAt);
  window.dispatchEvent(new Event("biotap-storage"));
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", () => {
    cachedGroups = null;
  });
}

export function findLocalGroupByName(name: string, groups = loadLocalGroups()): LocalGroup | undefined {
  const key = groupNameKey(name);
  if (!key) return undefined;
  return groups.find((group) => groupNameKey(group.name) === key);
}

export function findLocalGroupByCode(code: string, groups = loadLocalGroups()): LocalGroup | undefined {
  const inviteCode = normalizeInviteCode(code);
  if (!inviteCode) return undefined;
  return groups.find((group) => group.inviteCode === inviteCode);
}

export function findLocalGroup(idOrCode: string, groups = loadLocalGroups()): LocalGroup | undefined {
  const needle = idOrCode.trim();
  if (!needle) return undefined;
  return groups.find((group) => group.id === needle) ?? findLocalGroupByCode(needle, groups);
}

function uniqueInviteCode(groups: LocalGroup[]): string {
  const used = new Set(groups.map((group) => group.inviteCode));
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const code = generateInviteCode();
    if (!used.has(code)) return code;
  }
  throw new Error("Could not create an invite code. Try again.");
}

function currentMemberProfile(displayName?: string) {
  const dossier = loadFieldDossier();
  return {
    displayName: displayName || dossier.displayName || loadDisplayName(),
    avatarEmblem: dossier.avatarEmblem,
    avatarColor: dossier.avatarColor,
  };
}

export function upsertLocalGroup(group: LocalGroup): LocalGroup {
  const groups = loadLocalGroups().filter(
    (entry) => entry.id !== group.id && entry.inviteCode !== group.inviteCode,
  );
  const next = hydrateGroup(group);
  saveLocalGroups([next, ...groups]);
  return next;
}

export function replaceLocalGroups(groups: LocalGroup[]): void {
  saveLocalGroups(groups.map(hydrateGroup));
}

export function createLocalGroup(
  name: string,
  displayName?: string,
  extras?: { description?: string; emblem?: string },
): LocalGroup {
  const trimmed = validateGroupName(name);
  const existingGroups = loadLocalGroups();
  const duplicate = findLocalGroupByName(trimmed, existingGroups);
  if (duplicate) {
    throw new DuplicateGroupNameError(duplicate);
  }

  const ownerId = currentPlayerKey();
  const profile = currentMemberProfile(displayName);
  const createdAt = new Date().toISOString();
  const group: LocalGroup = {
    id: `group-${crypto.randomUUID()}`,
    name: trimmed,
    inviteCode: uniqueInviteCode(existingGroups),
    ownerId,
    ownerPlayerKey: ownerId,
    description: validateGroupDescription(extras?.description),
    emblem: normalizeGroupEmblem(extras?.emblem),
    maxMembers: GROUP_MAX_MEMBERS,
    createdAt,
    updatedAt: createdAt,
    members: [
      {
        userId: ownerId,
        playerKey: ownerId,
        displayName: profile.displayName,
        role: "owner",
        joinedAt: createdAt,
        avatarEmblem: profile.avatarEmblem,
        avatarColor: profile.avatarColor,
      },
    ],
  };
  saveLocalGroups([group, ...existingGroups]);
  return group;
}

export function joinLocalGroup(code: string, displayName?: string): LocalGroup {
  const inviteCode = normalizeInviteCode(code);
  if (!inviteCode) {
    throw new Error("Enter an invite code.");
  }
  if (!isValidInviteCode(inviteCode)) {
    throw new Error("Enter a valid 8-character invite code.");
  }
  const groups = loadLocalGroups();
  const group = groups.find((entry) => entry.inviteCode === inviteCode);
  if (!group) {
    throw new Error(
      "No group matches that invite code yet. Ask the owner to share the link, or try again when this device is online.",
    );
  }
  const userId = currentPlayerKey();
  if (group.members.some((member) => memberKey(member) === userId)) return group;
  if (!canJoinGroup(group.members.length)) {
    throw new Error("This group has reached its maximum of 20 members.");
  }
  const profile = currentMemberProfile(displayName);
  const nextGroups = groups.map((entry) =>
    entry.id === group.id
      ? {
          ...entry,
          updatedAt: new Date().toISOString(),
          members: [
            ...entry.members,
            {
              userId,
              playerKey: userId,
              displayName: profile.displayName,
              role: "member" as const,
              joinedAt: new Date().toISOString(),
              avatarEmblem: profile.avatarEmblem,
              avatarColor: profile.avatarColor,
            },
          ],
        }
      : entry,
  );
  saveLocalGroups(nextGroups);
  return nextGroups.find((entry) => entry.id === group.id) ?? group;
}

function requireLocalGroup(code: string): { groups: LocalGroup[]; group: LocalGroup; playerKey: string } {
  const groups = loadLocalGroups();
  const group = findLocalGroup(code, groups);
  if (!group) throw new Error("No group matches that invite code.");
  return { groups, group, playerKey: currentPlayerKey() };
}

function isLocalOwner(group: LocalGroup, playerKey: string): boolean {
  return (group.ownerPlayerKey ?? group.ownerId) === playerKey;
}

export function updateLocalGroup(
  code: string,
  patch: { name?: string; description?: string; emblem?: string },
): LocalGroup {
  const { groups, group, playerKey } = requireLocalGroup(code);
  if (!isLocalOwner(group, playerKey)) throw new Error("Only the group owner can do that.");
  const name = patch.name != null ? validateGroupName(patch.name) : group.name;
  if (patch.name != null) {
    const duplicate = groups.find(
      (entry) => entry.id !== group.id && groupNameKey(entry.name) === groupNameKey(name),
    );
    if (duplicate) throw new DuplicateGroupNameError(duplicate);
  }
  const next = {
    ...group,
    name,
    description: patch.description != null ? validateGroupDescription(patch.description) : group.description,
    emblem: patch.emblem != null ? normalizeGroupEmblem(patch.emblem) : group.emblem,
    updatedAt: new Date().toISOString(),
  };
  saveLocalGroups(groups.map((entry) => (entry.id === group.id ? next : entry)));
  return next;
}

export function rotateLocalInvite(code: string): LocalGroup {
  const { groups, group, playerKey } = requireLocalGroup(code);
  if (!isLocalOwner(group, playerKey)) throw new Error("Only the group owner can do that.");
  const next = {
    ...group,
    inviteCode: uniqueInviteCode(groups),
    updatedAt: new Date().toISOString(),
  };
  saveLocalGroups(groups.map((entry) => (entry.id === group.id ? next : entry)));
  return next;
}

export function removeLocalMember(code: string, memberPlayerKey: string): LocalGroup {
  const { groups, group, playerKey } = requireLocalGroup(code);
  if (!isLocalOwner(group, playerKey)) throw new Error("Only the group owner can do that.");
  if (memberPlayerKey === playerKey) {
    throw new Error("Owners leave by deleting the group or transferring ownership.");
  }
  if (!group.members.some((member) => memberKey(member) === memberPlayerKey)) {
    throw new Error("That naturalist is not in this group.");
  }
  const next = {
    ...group,
    updatedAt: new Date().toISOString(),
    members: group.members.filter((member) => memberKey(member) !== memberPlayerKey),
  };
  saveLocalGroups(groups.map((entry) => (entry.id === group.id ? next : entry)));
  return next;
}

export function transferLocalOwnership(code: string, nextOwnerPlayerKey: string): LocalGroup {
  const { groups, group, playerKey } = requireLocalGroup(code);
  if (!isLocalOwner(group, playerKey)) throw new Error("Only the group owner can do that.");
  if (nextOwnerPlayerKey === playerKey) throw new Error("Choose another member to own this group.");
  if (!group.members.some((member) => memberKey(member) === nextOwnerPlayerKey)) {
    throw new Error("That naturalist is not in this group.");
  }
  const next = {
    ...group,
    ownerId: nextOwnerPlayerKey,
    ownerPlayerKey: nextOwnerPlayerKey,
    updatedAt: new Date().toISOString(),
    members: group.members.map((member) => ({
      ...member,
      role: memberKey(member) === nextOwnerPlayerKey ? ("owner" as const) : ("member" as const),
    })),
  };
  saveLocalGroups(groups.map((entry) => (entry.id === group.id ? next : entry)));
  return next;
}

export function leaveLocalGroup(code: string): { archived: boolean } {
  const { groups, group, playerKey } = requireLocalGroup(code);
  const member = group.members.find((entry) => memberKey(entry) === playerKey);
  if (!member) throw new Error("You are not in this group.");
  if (isLocalOwner(group, playerKey)) {
    if (group.members.length > 1) {
      throw new Error("Transfer ownership or delete the group before leaving.");
    }
    saveLocalGroups(groups.filter((entry) => entry.id !== group.id));
    return { archived: true };
  }
  const next = {
    ...group,
    updatedAt: new Date().toISOString(),
    members: group.members.filter((entry) => memberKey(entry) !== playerKey),
  };
  saveLocalGroups(groups.map((entry) => (entry.id === group.id ? next : entry)));
  return { archived: false };
}

export function archiveLocalGroup(code: string): void {
  const { groups, group, playerKey } = requireLocalGroup(code);
  if (!isLocalOwner(group, playerKey)) throw new Error("Only the group owner can do that.");
  saveLocalGroups(groups.filter((entry) => entry.id !== group.id));
}

export function leaveAllLocalGroups(): void {
  const playerKey = currentPlayerKey();
  const remaining: LocalGroup[] = [];
  for (const group of loadLocalGroups()) {
    if (isLocalOwner(group, playerKey) && group.members.length <= 1) continue;
    if (isLocalOwner(group, playerKey) && group.members.length > 1) {
      const successor = group.members.find((member) => memberKey(member) !== playerKey);
      if (!successor) continue;
      remaining.push({
        ...group,
        ownerId: memberKey(successor),
        ownerPlayerKey: memberKey(successor),
        members: group.members
          .filter((member) => memberKey(member) !== playerKey)
          .map((member) => ({
            ...member,
            role: memberKey(member) === memberKey(successor) ? "owner" : "member",
          })),
      });
      continue;
    }
    remaining.push({
      ...group,
      members: group.members.filter((member) => memberKey(member) !== playerKey),
    });
  }
  saveLocalGroups(remaining.filter((group) => group.members.length > 0));
}

export function syncLocalMemberIdentity(displayName: string, avatarEmblem: GroupEmblem, avatarColor: FieldAccent): void {
  const playerKey = currentPlayerKey();
  const groups = loadLocalGroups().map((group) => ({
    ...group,
    members: group.members.map((member) =>
      memberKey(member) === playerKey
        ? { ...member, displayName, avatarEmblem, avatarColor: normalizeFieldAccent(avatarColor) }
        : member,
    ),
  }));
  saveLocalGroups(groups);
}

export function inviteLinkFor(code: string, origin = ""): string {
  return `${origin}/groups/${normalizeInviteCode(code)}`;
}

export function localMemberKey(member: LocalGroupMember): string {
  return memberKey(member);
}

export { normalizeGroupDescription };
