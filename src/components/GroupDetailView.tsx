"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AppShell } from "@/components/AppShell";
import { FieldEmblem } from "@/components/FieldEmblem";
import { FieldActionButton } from "@/components/field/FieldActionButton";
import { FieldConfirmDialog } from "@/components/field/FieldConfirmDialog";
import { useFieldToast } from "@/components/field/fieldToast";
import {
  GROUP_DESCRIPTION_MAX,
  GROUP_EMBLEMS,
  GROUP_MIN_MEMBERS,
  GROUP_NAME_MAX,
  groupCapacityLabel,
  normalizeInviteCode,
} from "@/domain/groups";
import { getPlayerKey } from "@/lib/storage";
import {
  archiveGroupEverywhere,
  fetchRemoteGroup,
  joinGroupEverywhere,
  leaveGroupEverywhere,
  removeMemberEverywhere,
  rotateInviteEverywhere,
  transferOwnershipEverywhere,
  updateGroupEverywhere,
} from "@/lib/groupsClient";
import {
  EMPTY_LOCAL_GROUPS,
  findLocalGroup,
  inviteLinkFor,
  loadLocalGroups,
  localMemberKey,
} from "@/lib/localGroups";
import { copyTextToClipboard } from "@/lib/shareText";

function subscribeGroups(listener: () => void): () => void {
  window.addEventListener("biotap-storage", listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener("biotap-storage", listener);
    window.removeEventListener("storage", listener);
  };
}

function subscribeLocation(listener: () => void): () => void {
  window.addEventListener("popstate", listener);
  return () => window.removeEventListener("popstate", listener);
}

function readOrigin(): string {
  return window.location.origin;
}

type ConfirmState =
  | { kind: "leave" }
  | { kind: "delete" }
  | { kind: "rotate" }
  | { kind: "kick"; memberKey: string; memberName: string }
  | { kind: "transfer"; memberKey: string; memberName: string };

export function GroupDetailView({
  code,
  created = false,
  joined = false,
}: {
  code: string;
  created?: boolean;
  joined?: boolean;
}) {
  const router = useRouter();
  const { showToast, dismissToast } = useFieldToast();
  const groups = useSyncExternalStore(subscribeGroups, loadLocalGroups, () => EMPTY_LOCAL_GROUPS);
  const origin = useSyncExternalStore(subscribeLocation, readOrigin, () => "");
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const group = findLocalGroup(code, groups);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftMotto, setDraftMotto] = useState("");
  const [draftEmblem, setDraftEmblem] = useState("compass");
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const inviteCode = group?.inviteCode ?? normalizeInviteCode(code);
  const inviteUrl = inviteLinkFor(inviteCode, origin);
  const playerKey = hydrated ? getPlayerKey() : "";
  const isMember = Boolean(group?.members.some((member) => localMemberKey(member) === playerKey));
  const isOwner = Boolean(
    group && ((group.ownerPlayerKey ?? group.ownerId) === playerKey || group.members.some((member) => localMemberKey(member) === playerKey && member.role === "owner")),
  );

  useEffect(() => {
    void fetchRemoteGroup(code);
    const timer = window.setInterval(() => {
      void fetchRemoteGroup(code);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [code]);

  const copyInvite = async () => {
    try {
      await copyTextToClipboard(inviteUrl);
      showToast({ message: "Invite link copied", tone: "copy" });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Could not copy the invite link.";
      setError(message);
      showToast({ message, tone: "error" });
      throw caught;
    }
  };

  const run = async (work: () => Promise<unknown>, after?: () => void) => {
    setError(null);
    try {
      await work();
      after?.();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Could not update this group.";
      setError(message);
      showToast({ message, tone: "error" });
      throw caught;
    }
  };

  const scores = useMemo(
    () =>
      (group?.members ?? [])
        .slice()
        .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.displayName.localeCompare(b.displayName)),
    [group],
  );

  const confirmCopy = (() => {
    if (!confirm) return null;
    if (confirm.kind === "leave") {
      return {
        title: "Leave this group?",
        description: "This cannot be undone from the old invite link.",
        confirmLabel: "Leave this group",
        pendingLabel: "Leaving…",
        successLabel: "Left group",
        tone: "destructive" as const,
      };
    }
    if (confirm.kind === "delete") {
      return {
        title: "Delete this group?",
        description: "This cannot be undone from the old invite link.",
        confirmLabel: "Delete this group",
        pendingLabel: "Deleting…",
        successLabel: "Group deleted",
        tone: "destructive" as const,
      };
    }
    if (confirm.kind === "rotate") {
      return {
        title: "Make a new invite code?",
        description: "The old invite code and link will stop working.",
        confirmLabel: "Rotate code",
        pendingLabel: "Rotating…",
        successLabel: "Code rotated",
        tone: "default" as const,
      };
    }
    if (confirm.kind === "kick") {
      return {
        title: `Remove ${confirm.memberName}?`,
        description: "They will lose this circle until they join again with a current invite.",
        confirmLabel: "Remove member",
        pendingLabel: "Removing…",
        successLabel: "Member removed",
        tone: "destructive" as const,
      };
    }
    return {
      title: `Make ${confirm.memberName} the owner?`,
      description: "You will stay in the group as a member, and they will manage invites and edits.",
      confirmLabel: "Make owner",
      pendingLabel: "Transferring…",
      successLabel: "Owner changed",
      tone: "default" as const,
    };
  })();

  return (
    <AppShell>
      <div className="flex min-w-0 flex-col gap-5">
        <p>
          <Link
            href="/groups"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--accent-brass)] underline-offset-2 hover:underline"
          >
            ← All groups
          </Link>
        </p>

        {created && group && (
          <p
            role="status"
            className="rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-4 py-3 text-sm font-semibold text-[var(--accent-brass)]"
          >
            Group created
          </p>
        )}
        {joined && group && !created && (
          <p
            role="status"
            className="rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-4 py-3 text-sm font-semibold text-[var(--accent-brass)]"
          >
            You joined this group
          </p>
        )}

        {!hydrated ? (
          <section className="topo-card rounded-[var(--radius-card)] p-[var(--pad-card)]">
            <p className="text-sm text-[var(--ink-muted)]">Loading group…</p>
          </section>
        ) : !group ? (
          <section className="topo-card rounded-[var(--radius-card)] p-[var(--pad-card)]">
            <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
              PRIVATE GROUP
            </p>
            <h1 className="font-serif mt-1 text-[length:var(--text-2xl)]">Join this field circle</h1>
            <p className="mt-2 max-w-2xl text-sm text-[var(--ink-secondary)]">
              Open the invite on this device to join. If the circle is already saved here, it will appear after you join.
            </p>
            {error ? (
              <p role="alert" className="mt-3 text-sm text-[#e6a84c]">
                {error}
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-3">
              {inviteCode && (
                <FieldActionButton
                  idleLabel="Join this group"
                  pendingLabel="Joining…"
                  successLabel="Joined"
                  onAction={async () => {
                    const joinedGroup = await joinGroupEverywhere(inviteCode);
                    showToast({ message: "You joined this group", tone: "success" });
                    router.push(`/groups/${joinedGroup.inviteCode}?joined=1`);
                  }}
                />
              )}
              <Link
                href="/groups"
                className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-5 py-2 text-sm"
              >
                Back to groups
              </Link>
            </div>
          </section>
        ) : (
          <>
            <section className="topo-card rounded-[var(--radius-card)] p-[var(--pad-card)]">
              <div className="flex min-w-0 items-start gap-3">
                <FieldEmblem emblem={group.emblem} size={56} title={`${group.name} emblem`} />
                <div className="min-w-0">
                  <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
                    FREE PRIVATE GROUP
                  </p>
                  <h1 className="font-serif mt-1 break-words text-[length:var(--text-2xl)]">{group.name}</h1>
                  {group.description ? (
                    <p className="mt-2 text-sm text-[var(--ink-secondary)]">{group.description}</p>
                  ) : null}
                  <p className="mt-2 text-sm text-[var(--ink-secondary)]">{groupCapacityLabel(group.members.length)}</p>
                </div>
              </div>
              {group.members.length < GROUP_MIN_MEMBERS && (
                <p className="mt-2 text-xs text-[var(--ink-muted)]">
                  Invite at least one friend so this circle reaches {GROUP_MIN_MEMBERS} members.
                </p>
              )}
              {!isMember ? (
                <div className="mt-4">
                  <FieldActionButton
                    idleLabel="Join this group"
                    pendingLabel="Joining…"
                    successLabel="Joined"
                    onAction={async () => {
                      await joinGroupEverywhere(group.inviteCode);
                      showToast({ message: "You joined this group", tone: "success" });
                    }}
                  />
                </div>
              ) : null}
            </section>

            <section className="topo-card rounded-[var(--radius-card)] p-5">
              <h2 className="font-serif text-xl">Invite</h2>
              <p className="mt-3 text-xs tracking-[0.08em] text-[var(--ink-muted)]">Invite code</p>
              <p className="tnum mt-1 text-lg text-[var(--accent-brass)]">{group.inviteCode}</p>
              <p className="mt-3 text-xs tracking-[0.08em] text-[var(--ink-muted)]">Share link</p>
              <p className="mt-1 break-all text-sm text-[var(--ink-secondary)]">{inviteUrl}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <FieldActionButton
                  variant="ghost"
                  idleLabel="Copy invite link"
                  pendingLabel="Copying…"
                  successLabel="Invite copied"
                  onAction={copyInvite}
                />
                {isOwner ? (
                  <button
                    type="button"
                    className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 py-2 text-sm"
                    onClick={() => {
                      dismissToast();
                      setConfirm({ kind: "rotate" });
                    }}
                  >
                    New invite code
                  </button>
                ) : null}
              </div>
            </section>

            <section className="topo-card rounded-[var(--radius-card)] p-5">
              <h2 className="font-serif text-xl">Members</h2>
              <ul className="mt-3 space-y-2 text-sm text-[var(--ink-secondary)]">
                {scores.map((member) => {
                  const key = localMemberKey(member);
                  const you = key === playerKey;
                  return (
                    <li key={key} className="rounded-2xl border border-[var(--border-subtle)] px-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <FieldEmblem
                          emblem={member.avatarEmblem ?? group.emblem}
                          color={member.avatarColor}
                          size={36}
                          title={`${member.displayName} emblem`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[var(--ink-primary)]">
                            {you ? "You" : member.displayName} · {member.role}
                          </p>
                          <p className="tnum text-xs text-[var(--ink-muted)]">
                            {member.score == null ? "No Daily 5 score yet today" : `${member.score} today`}
                          </p>
                        </div>
                      </div>
                      {isOwner && !you ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 py-2 text-sm"
                            onClick={() => {
                              dismissToast();
                              setConfirm({ kind: "transfer", memberKey: key, memberName: member.displayName });
                            }}
                          >
                            Make owner
                          </button>
                          <button
                            type="button"
                            className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 py-2 text-sm"
                            onClick={() => {
                              dismissToast();
                              setConfirm({ kind: "kick", memberKey: key, memberName: member.displayName });
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>

            {isOwner ? (
              <section className="topo-card rounded-[var(--radius-card)] p-5">
                <h2 className="font-serif text-xl">Owner tools</h2>
                {editing ? (
                  <form
                    className="mt-3 flex flex-col gap-3"
                    onSubmit={(event) => {
                      event.preventDefault();
                    }}
                  >
                    <label className="text-sm text-[var(--ink-secondary)]" htmlFor="edit-group-name">
                      Group name
                      <input
                        id="edit-group-name"
                        value={draftName}
                        maxLength={GROUP_NAME_MAX}
                        onChange={(event) => setDraftName(event.target.value)}
                        className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-control)] bg-black/20 px-3 py-2 text-[var(--ink-primary)]"
                      />
                    </label>
                    <label className="text-sm text-[var(--ink-secondary)]" htmlFor="edit-group-motto">
                      Motto
                      <input
                        id="edit-group-motto"
                        value={draftMotto}
                        maxLength={GROUP_DESCRIPTION_MAX}
                        onChange={(event) => setDraftMotto(event.target.value)}
                        className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-control)] bg-black/20 px-3 py-2 text-[var(--ink-primary)]"
                      />
                    </label>
                    <fieldset>
                      <legend className="text-sm text-[var(--ink-secondary)]">Field emblem</legend>
                      <div className="mt-2 grid grid-cols-4 gap-2">
                      {GROUP_EMBLEMS.map((id) => (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={draftEmblem === id}
                          aria-label={`${id} emblem`}
                          onClick={() => setDraftEmblem(id)}
                          className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-2xl border p-1 ${
                            draftEmblem === id
                              ? "border-[var(--border-accent)] bg-[var(--accent-brass-tint)]"
                              : "border-[var(--border-subtle)]"
                          }`}
                        >
                          <FieldEmblem emblem={id} size={32} />
                        </button>
                      ))}
                      </div>
                    </fieldset>
                    <div className="flex flex-wrap gap-2">
                      <FieldActionButton
                        type="button"
                        idleLabel="Save group"
                        pendingLabel="Saving…"
                        successLabel="Saved"
                        onAction={async () => {
                          await run(
                            () =>
                              updateGroupEverywhere(group.inviteCode, {
                                name: draftName,
                                description: draftMotto,
                                emblem: draftEmblem,
                              }),
                            () => {
                              setEditing(false);
                              showToast({ message: "Group saved", tone: "success" });
                            },
                          );
                        }}
                      />
                      <button
                        type="button"
                        className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
                        onClick={() => setEditing(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    className="btn-ghost mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 py-2 text-sm"
                    onClick={() => {
                      setDraftName(group.name);
                      setDraftMotto(group.description ?? "");
                      setDraftEmblem(group.emblem ?? "compass");
                      setEditing(true);
                    }}
                  >
                    Edit group
                  </button>
                )}
                <button
                  type="button"
                  className="btn-ghost mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 py-2 text-sm"
                  onClick={() => {
                    dismissToast();
                    setConfirm({ kind: "delete" });
                  }}
                >
                  Delete group
                </button>
              </section>
            ) : null}

            {isMember ? (
              <section className="topo-card rounded-[var(--radius-card)] p-5">
                <button
                  type="button"
                  className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 py-2 text-sm"
                  onClick={() => {
                    dismissToast();
                    setConfirm({ kind: "leave" });
                  }}
                >
                  Leave group
                </button>
              </section>
            ) : null}

            {error ? (
              <p role="alert" className="text-sm text-[#e6a84c]">
                {error}
              </p>
            ) : null}

            {confirm && confirmCopy ? (
              <FieldConfirmDialog
                open
                title={confirmCopy.title}
                description={confirmCopy.description}
                confirmLabel={confirmCopy.confirmLabel}
                pendingLabel={confirmCopy.pendingLabel}
                successLabel={confirmCopy.successLabel}
                tone={confirmCopy.tone}
                onClose={() => setConfirm(null)}
                onConfirm={async () => {
                  const current = confirm;
                  if (current.kind === "leave") {
                    await run(
                      () => leaveGroupEverywhere(group.inviteCode),
                      () => {
                        showToast({ message: "Left group", tone: "destructive" });
                        router.push("/groups");
                      },
                    );
                    return;
                  }
                  if (current.kind === "delete") {
                    await run(
                      () => archiveGroupEverywhere(group.inviteCode),
                      () => {
                        showToast({ message: "Group deleted", tone: "destructive" });
                        router.push("/groups");
                      },
                    );
                    return;
                  }
                  if (current.kind === "rotate") {
                    await run(async () => {
                      const next = await rotateInviteEverywhere(group.inviteCode);
                      showToast({ message: "Invite code rotated", tone: "success" });
                      router.replace(`/groups/${next.inviteCode}`);
                    });
                    return;
                  }
                  if (current.kind === "kick") {
                    await run(
                      () => removeMemberEverywhere(group.inviteCode, current.memberKey),
                      () => showToast({ message: "Member removed", tone: "destructive" }),
                    );
                    return;
                  }
                  await run(
                    () => transferOwnershipEverywhere(group.inviteCode, current.memberKey),
                    () => showToast({ message: "Ownership transferred", tone: "success" }),
                  );
                }}
              />
            ) : null}
          </>
        )}
      </div>
    </AppShell>
  );
}
