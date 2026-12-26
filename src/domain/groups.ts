export const GROUP_MIN_MEMBERS = 2;
export const GROUP_MAX_MEMBERS = 20;
export const GROUP_NAME_MAX = 40;
export const GROUP_DESCRIPTION_MAX = 120;
export const INVITE_CODE_LENGTH = 8;
export const PLAYER_KEY_MAX = 80;

export const GROUP_EMBLEMS = [
  "compass",
  "owl",
  "fox",
  "whale",
  "fern",
  "moth",
  "heron",
  "beetle",
] as const;

export type GroupEmblem = (typeof GROUP_EMBLEMS)[number];

export const FIELD_ACCENTS = [
  "brass",
  "emerald",
  "clay",
  "dusk",
  "moss",
  "ivory",
] as const;

export type FieldAccent = (typeof FIELD_ACCENTS)[number];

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

export function sanitizePlayerKey(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, "").trim().slice(0, PLAYER_KEY_MAX);
}

export function isGroupEmblem(value: string | null | undefined): value is GroupEmblem {
  return Boolean(value) && (GROUP_EMBLEMS as readonly string[]).includes(value!);
}

export function isFieldAccent(value: string | null | undefined): value is FieldAccent {
  return Boolean(value) && (FIELD_ACCENTS as readonly string[]).includes(value!);
}

export function normalizeGroupDescription(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim().slice(0, GROUP_DESCRIPTION_MAX);
}

export function normalizeGroupEmblem(value: string | null | undefined): GroupEmblem {
  return isGroupEmblem(value) ? value : "compass";
}

export function normalizeFieldAccent(value: string | null | undefined): FieldAccent {
  return isFieldAccent(value) ? value : "brass";
}

export function validateGroupName(name: string): string {
  const trimmed = normalizeGroupName(name);
  if (!trimmed) throw new Error("Enter a group name.");
  if (trimmed.length > GROUP_NAME_MAX) {
    throw new Error(`Group names can be up to ${GROUP_NAME_MAX} characters.`);
  }
  return trimmed;
}

export function validateGroupDescription(value: string | null | undefined): string {
  const cleaned = (value ?? "").replace(/\s+/g, " ").trim();
  if (cleaned.length > GROUP_DESCRIPTION_MAX) {
    throw new Error(`Mottos can be up to ${GROUP_DESCRIPTION_MAX} characters.`);
  }
  return cleaned;
}
