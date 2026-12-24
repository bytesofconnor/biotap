import {
  GROUP_MAX_MEMBERS,
  GROUP_NAME_MAX,
  canJoinGroup,
  generateInviteCode,
  groupNameKey,
  isValidInviteCode,
  normalizeGroupName,
  normalizeInviteCode,
} from "@/domain/groups";
import { getPlayerKey } from "@/lib/storage";

const GROUPS_KEY = "biotap:v1:groups";

export type LocalGroupMember = {
  userId: string;
  displayName: string;
  role: "owner" | "member";
  joinedAt: string;
};

export type LocalGroup = {
  id: string;
  name: string;
  inviteCode: string;
  ownerId: string;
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

export function resetLocalGroupsCache(): void {
  cachedGroups = null;
}

export function loadLocalGroups(): LocalGroup[] {
  if (!canUseDom()) return EMPTY_LOCAL_GROUPS;
  if (cachedGroups) return cachedGroups;
  try {
    const raw = window.localStorage.getItem(GROUPS_KEY);
    cachedGroups = raw ? (JSON.parse(raw) as LocalGroup[]) : EMPTY_LOCAL_GROUPS;
    return cachedGroups;
  } catch {
    cachedGroups = EMPTY_LOCAL_GROUPS;
    return cachedGroups;
  }
}

function saveLocalGroups(groups: LocalGroup[]): void {
  if (!canUseDom()) {
    throw new Error("Could not save this group on this device.");
  }
  const snapshot = groups.map((group) => ({
    ...group,
    members: group.members.map((member) => ({ ...member })),
  }));
  try {
    window.localStorage.setItem(GROUPS_KEY, JSON.stringify(snapshot));
  } catch {
    throw new Error("Could not save this group on this device.");
  }
  cachedGroups = snapshot;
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

export function createLocalGroup(name: string, displayName = "You"): LocalGroup {
  const trimmed = normalizeGroupName(name);
  if (!trimmed) {
    throw new Error("Enter a group name.");
  }
  if (trimmed.length > GROUP_NAME_MAX) {
    throw new Error(`Group names can be up to ${GROUP_NAME_MAX} characters.`);
  }
  const existingGroups = loadLocalGroups();
  const duplicate = findLocalGroupByName(trimmed, existingGroups);
  if (duplicate) {
    throw new DuplicateGroupNameError(duplicate);
  }

  let ownerId: string;
  try {
    ownerId = getPlayerKey();
  } catch {
    throw new Error("Could not save this group on this device.");
  }

  const group: LocalGroup = {
    id: `group-${crypto.randomUUID()}`,
    name: trimmed,
    inviteCode: uniqueInviteCode(existingGroups),
    ownerId,
    maxMembers: GROUP_MAX_MEMBERS,
    createdAt: new Date().toISOString(),
    members: [
      {
        userId: ownerId,
        displayName,
        role: "owner",
        joinedAt: new Date().toISOString(),
      },
    ],
  };
  saveLocalGroups([group, ...existingGroups]);
  return group;
}

export function joinLocalGroup(code: string, displayName = "You"): LocalGroup {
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
    throw new Error("No local group matches that invite code yet. Ask the owner to share the link from this device, or connect Convex to join across devices.");
  }
  let userId: string;
  try {
    userId = getPlayerKey();
  } catch {
    throw new Error("Could not save this group on this device.");
  }
  if (group.members.some((member) => member.userId === userId)) return group;
  if (!canJoinGroup(group.members.length)) {
    throw new Error("This group has reached its maximum of 20 members.");
  }
  const nextGroups = groups.map((entry) =>
    entry.id === group.id
      ? {
          ...entry,
          members: [
            ...entry.members,
            {
              userId,
              displayName,
              role: "member" as const,
              joinedAt: new Date().toISOString(),
            },
          ],
        }
      : entry,
  );
  saveLocalGroups(nextGroups);
  return nextGroups.find((entry) => entry.id === group.id) ?? group;
}

export function inviteLinkFor(code: string, origin = ""): string {
  return `${origin}/groups?join=${normalizeInviteCode(code)}`;
}
