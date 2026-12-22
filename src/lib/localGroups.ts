import {
  GROUP_MAX_MEMBERS,
  canJoinGroup,
  generateInviteCode,
  isValidInviteCode,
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

function canUseDom(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

let cachedGroups: LocalGroup[] | null = null;
export const EMPTY_LOCAL_GROUPS: LocalGroup[] = [];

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
  if (!canUseDom()) return;
  cachedGroups = groups;
  window.localStorage.setItem(GROUPS_KEY, JSON.stringify(groups));
  window.dispatchEvent(new Event("biotap-storage"));
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", () => {
    cachedGroups = null;
  });
}

export function createLocalGroup(name: string, displayName = "You"): LocalGroup {
  const ownerId = getPlayerKey();
  const group: LocalGroup = {
    id: `group-${crypto.randomUUID()}`,
    name: name.trim() || "Field Circle",
    inviteCode: generateInviteCode(),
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
  saveLocalGroups([group, ...loadLocalGroups()]);
  return group;
}

export function joinLocalGroup(code: string, displayName = "You"): LocalGroup {
  const inviteCode = normalizeInviteCode(code);
  if (!isValidInviteCode(inviteCode)) {
    throw new Error("Enter a valid 8-character invite code.");
  }
  const groups = loadLocalGroups();
  const group = groups.find((entry) => entry.inviteCode === inviteCode);
  if (!group) {
    throw new Error("No local group matches that invite code yet. Ask the owner to share the link from this device, or connect Convex to join across devices.");
  }
  const userId = getPlayerKey();
  if (group.members.some((member) => member.userId === userId)) return group;
  if (!canJoinGroup(group.members.length)) {
    throw new Error("This group has reached its maximum of 20 members.");
  }
  group.members.push({
    userId,
    displayName,
    role: "member",
    joinedAt: new Date().toISOString(),
  });
  saveLocalGroups(groups);
  return group;
}

export function inviteLinkFor(code: string, origin = ""): string {
  return `${origin}/groups?join=${normalizeInviteCode(code)}`;
}
