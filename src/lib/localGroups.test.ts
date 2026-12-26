import { beforeEach, describe, expect, it } from "vitest";
import { groupNameKey, groupNamesMatch, groupPagePath } from "@/domain/groups";
import {
  createLocalGroup,
  DuplicateGroupNameError,
  findLocalGroupByName,
  joinLocalGroup,
  loadLocalGroups,
  resetLocalGroupsCache,
  transferLocalOwnership,
  rotateLocalInvite,
  archiveLocalGroup,
  findLocalGroupByCode,
} from "@/lib/localGroups";

describe("local groups", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetLocalGroupsCache();
  });

  it("creates a short name like ccc and persists it across reload", () => {
    const group = createLocalGroup("ccc");
    expect(group.name).toBe("ccc");
    expect(group.inviteCode).toHaveLength(8);
    resetLocalGroupsCache();
    expect(loadLocalGroups()).toHaveLength(1);
    expect(loadLocalGroups()[0]?.name).toBe("ccc");
    expect(groupPagePath(group.inviteCode, "created")).toBe(`/groups/${group.inviteCode}?created=1`);
  });

  it("rejects duplicate names after trim and case folding", () => {
    const first = createLocalGroup("ccc");
    expect(() => createLocalGroup("CCC")).toThrow(DuplicateGroupNameError);
    expect(() => createLocalGroup(" ccc ")).toThrow(/already exists/);
    expect(loadLocalGroups()).toHaveLength(1);
    expect(findLocalGroupByName("Ccc")?.id).toBe(first.id);
    expect(groupNamesMatch(" Field Crew ", "field crew")).toBe(true);
    expect(groupNameKey("  Dawn   Chorus ")).toBe("dawn chorus");
  });

  it("rejects empty names and overlong names with a readable error", () => {
    expect(() => createLocalGroup("   ")).toThrow("Enter a group name.");
    expect(() => createLocalGroup("x".repeat(41))).toThrow("Group names can be up to 40 characters.");
    expect(loadLocalGroups()).toHaveLength(0);
  });

  it("joins an existing local group and reports invalid codes", () => {
    const group = createLocalGroup("Field Crew");
    window.localStorage.setItem("biotap:v1:player", "other-player");
    const joined = joinLocalGroup(group.inviteCode.toLowerCase());
    expect(joined.members).toHaveLength(2);
    expect(() => joinLocalGroup("")).toThrow("Enter an invite code.");
    expect(() => joinLocalGroup("nope")).toThrow("Enter a valid 8-character invite code.");
    expect(() => joinLocalGroup("ABCDEFGH")).toThrow(/No group matches/);
  });

  it("lets a member leave and lets the owner transfer, rotate, and delete", () => {
    const group = createLocalGroup("Night Herons", "You", { description: "After dusk", emblem: "heron" });
    expect(group.description).toBe("After dusk");
    expect(group.emblem).toBe("heron");
    window.localStorage.setItem("biotap:v1:player", "second-naturalist");
    resetLocalGroupsCache();
    joinLocalGroup(group.inviteCode, "Ridge");
    window.localStorage.setItem("biotap:v1:player", group.ownerId);
    resetLocalGroupsCache();
    const transferred = transferLocalOwnership(group.inviteCode, "second-naturalist");
    expect(transferred.ownerPlayerKey).toBe("second-naturalist");
    expect(transferred.members.find((member) => member.playerKey === "second-naturalist")?.role).toBe("owner");
    window.localStorage.setItem("biotap:v1:player", "second-naturalist");
    resetLocalGroupsCache();
    const rotated = rotateLocalInvite(group.inviteCode);
    expect(rotated.inviteCode).not.toBe(group.inviteCode);
    expect(findLocalGroupByCode(group.inviteCode)).toBeUndefined();
    archiveLocalGroup(rotated.inviteCode);
    expect(loadLocalGroups()).toHaveLength(0);
  });
});
