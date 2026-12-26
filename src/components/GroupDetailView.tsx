"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AppShell } from "@/components/AppShell";
import { FieldEmblem } from "@/components/FieldEmblem";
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
  const groups = useSyncExternalStore(subscribeGroups, loadLocalGroups, () => EMPTY_LOCAL_GROUPS);
  const origin = useSyncExternalStore(subscribeLocation, readOrigin, () => "");
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const group = findLocalGroup(code, groups);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftMotto, setDraftMotto] = useState("");
  const [draftEmblem, setDraftEmblem] = useState("compass");
  const [confirm, setConfirm] = useState<"leave" | "delete" | "rotate" | null>(null);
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
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      const area = document.createElement("textarea");
      area.value = inviteUrl;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const run = async (work: () => Promise<unknown>, after?: () => void) => {
    setError(null);
    try {
      await work();
      after?.();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update this group.");
    }
  };

  const scores = useMemo(
    () =>
      (group?.members ?? [])
        .slice()
        .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.displayName.localeCompare(b.displayName)),
    [group],
  );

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
          <section className="topo-card rounded-[28px] p-[var(--pad-card)]">
            <p className="text-sm text-[var(--ink-muted)]">Loading group…</p>
          </section>
        ) : !group ? (
          <section className="topo-card rounded-[28px] p-[var(--pad-card)]">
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
                <button
                  type="button"
                  className="btn-primary inline-flex min-h-11 cursor-pointer items-center rounded-full px-5 py-2 text-sm"
                  onClick={() => {
                    void run(async () => {
                      const joinedGroup = await joinGroupEverywhere(inviteCode);
                      router.push(`/groups/${joinedGroup.inviteCode}?joined=1`);
                    });
                  }}
                >
                  Join this group
                </button>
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
            <section className="topo-card rounded-[28px] p-[var(--pad-card)]">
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
                <button
                  type="button"
                  className="btn-primary mt-4 inline-flex min-h-11 cursor-pointer items-center rounded-full px-5 py-2 text-sm"
                  onClick={() => {
                    void run(async () => {
                      await joinGroupEverywhere(group.inviteCode);
                    });
                  }}
                >
                  Join this group
                </button>
              ) : null}
            </section>

            <section className="topo-card rounded-[24px] p-5">
              <h2 className="font-serif text-xl">Invite</h2>
              <p className="mt-3 text-xs tracking-[0.08em] text-[var(--ink-muted)]">Invite code</p>
              <p className="tnum mt-1 text-lg text-[var(--accent-brass)]">{group.inviteCode}</p>
              <p className="mt-3 text-xs tracking-[0.08em] text-[var(--ink-muted)]">Share link</p>
              <p className="mt-1 break-all text-sm text-[var(--ink-secondary)]">{inviteUrl}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 py-2 text-sm"
                  onClick={() => {
                    void copyInvite();
                  }}
                >
                  {copied ? "Invite copied" : "Copy invite link"}
                </button>
                {isOwner ? (
                  <button
                    type="button"
                    className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 py-2 text-sm"
                    onClick={() => setConfirm("rotate")}
                  >
                    New invite code
                  </button>
                ) : null}
              </div>
            </section>

            <section className="topo-card rounded-[24px] p-5">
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
                              void run(() => transferOwnershipEverywhere(group.inviteCode, key));
                            }}
                          >
                            Make owner
                          </button>
                          <button
                            type="button"
                            className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 py-2 text-sm"
                            onClick={() => {
                              void run(() => removeMemberEverywhere(group.inviteCode, key));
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
              <section className="topo-card rounded-[24px] p-5">
                <h2 className="font-serif text-xl">Owner tools</h2>
                {editing ? (
                  <form
                    className="mt-3 flex flex-col gap-3"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void run(
                        () =>
                          updateGroupEverywhere(group.inviteCode, {
                            name: draftName,
                            description: draftMotto,
                            emblem: draftEmblem,
                          }),
                        () => setEditing(false),
                      );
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
                      <button type="submit" className="btn-primary inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm">
                        Save group
                      </button>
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
                  onClick={() => setConfirm("delete")}
                >
                  Delete group
                </button>
              </section>
            ) : null}

            {isMember ? (
              <section className="topo-card rounded-[24px] p-5">
                <button
                  type="button"
                  className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 py-2 text-sm"
                  onClick={() => setConfirm("leave")}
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

            {confirm ? (
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="group-confirm-title"
                className="fixed inset-0 z-40 flex items-end justify-center bg-[var(--surface-backdrop)] p-4 sm:items-center"
              >
                <div className="w-full max-w-md rounded-[24px] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
                  <h2 id="group-confirm-title" className="font-serif text-xl">
                    {confirm === "leave"
                      ? "Leave this group?"
                      : confirm === "delete"
                        ? "Delete this group?"
                        : "Make a new invite code?"}
                  </h2>
                  <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                    {confirm === "rotate"
                      ? "The old invite code and link will stop working."
                      : "This cannot be undone from the old invite link."}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn-primary inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
                      onClick={() => {
                        const current = confirm;
                        setConfirm(null);
                        if (current === "leave") {
                          void run(
                            () => leaveGroupEverywhere(group.inviteCode),
                            () => router.push("/groups"),
                          );
                        } else if (current === "delete") {
                          void run(
                            () => archiveGroupEverywhere(group.inviteCode),
                            () => router.push("/groups"),
                          );
                        } else {
                          void run(async () => {
                            const next = await rotateInviteEverywhere(group.inviteCode);
                            router.replace(`/groups/${next.inviteCode}`);
                          });
                        }
                      }}
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
                      onClick={() => setConfirm(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>
    </AppShell>
  );
}
