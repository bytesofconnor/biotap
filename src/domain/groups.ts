export const GROUP_MIN_MEMBERS = 2;
export const GROUP_MAX_MEMBERS = 20;
export const GROUP_NAME_MAX = 40;
export const INVITE_CODE_LENGTH = 8;

const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateInviteCode(random: () => number = Math.random): string {
  let code = "";
  for (let i = 0; i < INVITE_CODE_LENGTH; i += 1) {
    const index = Math.floor(random() * INVITE_ALPHABET.length) % INVITE_ALPHABET.length;
    code += INVITE_ALPHABET[index] ?? "A";
  }
  return code;
}

export function normalizeInviteCode(code: string): string {
  return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isValidInviteCode(code: string): boolean {
  const normalized = normalizeInviteCode(code);
  return normalized.length === INVITE_CODE_LENGTH && [...normalized].every((char) => INVITE_ALPHABET.includes(char));
}

export function canJoinGroup(memberCount: number): boolean {
  return memberCount < GROUP_MAX_MEMBERS;
}

export function isPrivateGroupSize(memberCount: number): boolean {
  return memberCount >= 1 && memberCount <= GROUP_MAX_MEMBERS;
}

export function groupCapacityLabel(memberCount: number): string {
  return `${memberCount} / ${GROUP_MAX_MEMBERS} members · free private groups of ${GROUP_MIN_MEMBERS}–${GROUP_MAX_MEMBERS}`;
}

export function normalizeGroupName(name: string): string {
  return name.replace(/\s+/g, " ").trim();
}

export function groupNameKey(name: string): string {
  return normalizeGroupName(name).toLocaleLowerCase();
}

export function groupNamesMatch(left: string, right: string): boolean {
  const a = groupNameKey(left);
  const b = groupNameKey(right);
  return Boolean(a) && a === b;
}

export function groupPagePath(inviteCode: string, notice?: "created" | "joined"): string {
  const code = normalizeInviteCode(inviteCode);
  return notice ? `/groups/${code}?${notice}=1` : `/groups/${code}`;
}
