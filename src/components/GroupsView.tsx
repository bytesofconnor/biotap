"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AppShell } from "@/components/AppShell";
import { FieldEmblem } from "@/components/FieldEmblem";
import { FieldActionButton } from "@/components/field/FieldActionButton";
import { useFieldToast } from "@/components/field/fieldToast";
import {
  GROUP_DESCRIPTION_MAX,
  GROUP_EMBLEMS,
  GROUP_MAX_MEMBERS,
  GROUP_MIN_MEMBERS,
  GROUP_NAME_MAX,
  groupCapacityLabel,
  groupPagePath,
} from "@/domain/groups";
import { convexConfigured } from "@/lib/storage";
import { createGroupEverywhere, joinGroupEverywhere, refreshRemoteGroups } from "@/lib/groupsClient";
import {
  DuplicateGroupNameError,
  EMPTY_LOCAL_GROUPS,
  inviteLinkFor,
  loadLocalGroups,
  type LocalGroup,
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

function readJoinCode(): string {
  return new URLSearchParams(window.location.search).get("join") ?? "";
}

export function GroupsView() {
  const router = useRouter();
  const { showToast } = useFieldToast();
  const groups = useSyncExternalStore(subscribeGroups, loadLocalGroups, () => EMPTY_LOCAL_GROUPS);
  const [name, setName] = useState("Dawn Chorus");
  const [description, setDescription] = useState("");
  const [emblem, setEmblem] = useState("compass");
  const joinFromUrl = useSyncExternalStore(subscribeLocation, readJoinCode, () => "");
  const [codeOverride, setCodeOverride] = useState<string | null>(null);
  const code = codeOverride ?? joinFromUrl;
  const [createError, setCreateError] = useState<string | null>(null);
  const [duplicateGroup, setDuplicateGroup] = useState<LocalGroup | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const creatingRef = useRef(false);
  const joiningRef = useRef(false);
  const origin = useSyncExternalStore(subscribeLocation, readOrigin, () => "");
  const live = convexConfigured();
  const previewNote = live
    ? "Groups stay with this field notebook and refresh across your devices when you are online."
    : "Groups are saved on this device for now.";

  useEffect(() => {
    void refreshRemoteGroups();
    const timer = window.setInterval(() => {
      void refreshRemoteGroups();
    }, 8000);
    return () => window.clearInterval(timer);
  }, []);

  const active = useMemo(() => groups[0] ?? null, [groups]);

  return (
    <AppShell>
      <div className="flex min-w-0 flex-col gap-5">
        <section className="topo-card rounded-[28px] p-[var(--pad-card)]">
          <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
            FREE PRIVATE GROUPS
          </p>
          <h1 className="font-serif mt-1 text-[length:var(--text-2xl)]">Groups</h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--ink-secondary)]">
            Create or join a private circle of {GROUP_MIN_MEMBERS}–{GROUP_MAX_MEMBERS} naturalists. Daily scores stay
            among people you invite. No paywall.
          </p>
          <p className="mt-2 text-xs text-[var(--ink-muted)]">{previewNote}</p>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <form
            className="topo-card rounded-[24px] p-5"
            onSubmit={(event) => {
              event.preventDefault();
              if (creatingRef.current) return;
              creatingRef.current = true;
              setCreating(true);
              setCreateError(null);
              setDuplicateGroup(null);
              void createGroupEverywhere(name, { description, emblem })
                .then((group) => {
                  setName("");
                  showToast({ message: "Group created", tone: "success" });
                  router.push(groupPagePath(group.inviteCode, "created"));
                })
                .catch((caught: unknown) => {
                  if (caught instanceof DuplicateGroupNameError) {
                    setCreateError(caught.message);
                    setDuplicateGroup(caught.existing);
                  } else {
                    const message = caught instanceof Error ? caught.message : "Could not create group.";
                    setCreateError(message);
                    showToast({ message, tone: "error" });
                  }
                  creatingRef.current = false;
                  setCreating(false);
                });
            }}
          >
            <h2 className="font-serif text-xl">Create a group</h2>
            <label className="mt-3 block text-sm text-[var(--ink-secondary)]" htmlFor="group-name">
              Group name
              <input
                id="group-name"
                value={name}
                maxLength={GROUP_NAME_MAX}
                autoComplete="off"
                aria-invalid={createError ? true : undefined}
                aria-describedby={createError ? "group-create-error" : undefined}
                onChange={(event) => {
                  setName(event.target.value);
                  setCreateError(null);
                  setDuplicateGroup(null);
                }}
                className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-control)] bg-black/20 px-3 py-2 text-[var(--ink-primary)]"
              />
            </label>
            <label className="mt-3 block text-sm text-[var(--ink-secondary)]" htmlFor="group-motto">
              Motto
              <input
                id="group-motto"
                value={description}
                maxLength={GROUP_DESCRIPTION_MAX}
                autoComplete="off"
                onChange={(event) => setDescription(event.target.value)}
                className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-control)] bg-black/20 px-3 py-2 text-[var(--ink-primary)]"
              />
            </label>
            <fieldset className="mt-3">
              <legend className="text-sm text-[var(--ink-secondary)]">Field emblem</legend>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {GROUP_EMBLEMS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={emblem === id}
                    aria-label={`${id} emblem`}
                    onClick={() => setEmblem(id)}
                    className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-2xl border p-1 ${
                      emblem === id
                        ? "border-[var(--border-accent)] bg-[var(--accent-brass-tint)]"
                        : "border-[var(--border-subtle)]"
                    }`}
                  >
                    <FieldEmblem emblem={id} size={36} title={`${id} emblem`} />
                  </button>
                ))}
              </div>
            </fieldset>
            {createError && (
              <div id="group-create-error" role="alert" className="mt-3 text-sm text-[#e6a84c]">
                <p>{createError}</p>
                {duplicateGroup && (
                  <Link
                    href={groupPagePath(duplicateGroup.inviteCode)}
                    className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-[var(--accent-brass)] underline-offset-2 hover:underline"
                  >
                    Open existing group
                  </Link>
                )}
              </div>
            )}
            <FieldActionButton
              type="submit"
              className="mt-4 whitespace-nowrap px-5"
              idleLabel="Create free group"
              pendingLabel="Creating…"
              successLabel="Created"
              phase={creating ? "pending" : "idle"}
              disabled={creating}
            />
          </form>

          <form
            className="topo-card rounded-[24px] p-5"
            onSubmit={(event) => {
              event.preventDefault();
              if (joiningRef.current) return;
              joiningRef.current = true;
              setJoining(true);
              setJoinError(null);
              void joinGroupEverywhere(code)
                .then((group) => {
                  setCodeOverride("");
                  showToast({ message: "You joined this group", tone: "success" });
                  router.push(groupPagePath(group.inviteCode, "joined"));
                })
                .catch((caught: unknown) => {
                  const message = caught instanceof Error ? caught.message : "Could not join group.";
                  setJoinError(message);
                  showToast({ message, tone: "error" });
                  joiningRef.current = false;
                  setJoining(false);
                });
            }}
          >
            <h2 className="font-serif text-xl">Join with invite code</h2>
            <label className="mt-3 block text-sm text-[var(--ink-secondary)]" htmlFor="group-invite-code">
              Invite code
              <input
                id="group-invite-code"
                value={code}
                autoComplete="off"
                spellCheck={false}
                aria-invalid={joinError ? true : undefined}
                aria-describedby={joinError ? "group-join-error" : undefined}
                onChange={(event) => {
                  setCodeOverride(event.target.value);
                  setJoinError(null);
                }}
                className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-control)] bg-black/20 px-3 py-2 uppercase tracking-[0.16em] text-[var(--ink-primary)]"
              />
            </label>
            {joinError && (
              <p id="group-join-error" role="alert" className="mt-3 text-sm text-[#e6a84c]">
                {joinError}
              </p>
            )}
            <FieldActionButton
              type="submit"
              variant="ghost"
              className="mt-4 whitespace-nowrap px-5"
              idleLabel="Join group"
              pendingLabel="Joining…"
              successLabel="Joined"
              phase={joining ? "pending" : "idle"}
              disabled={joining}
            />
          </form>
        </section>

        <section className="topo-card rounded-[24px] p-5">
          <h2 className="font-serif text-xl">Your groups</h2>
          {groups.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--ink-muted)]">No groups yet. Create one to generate an invite link.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {groups.map((group) => (
                <li key={group.id}>
                  <Link
                    href={groupPagePath(group.inviteCode)}
                    className="block rounded-2xl border border-[var(--border-subtle)] p-4 transition hover:border-[var(--border-hover)]"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <FieldEmblem emblem={group.emblem} size={44} title={`${group.name} emblem`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-serif text-lg break-words">{group.name}</p>
                            <p className="text-xs tracking-[0.08em] text-[var(--ink-muted)]">
                              {groupCapacityLabel(group.members.length)}
                            </p>
                          </div>
                          <p className="tnum text-sm text-[var(--accent-brass)]">{group.inviteCode}</p>
                        </div>
                        {group.description ? (
                          <p className="mt-2 text-sm text-[var(--ink-secondary)]">{group.description}</p>
                        ) : null}
                        <p className="mt-2 break-all text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                          {inviteLinkFor(group.inviteCode, origin)}
                        </p>
                        <p className="mt-3 text-sm font-semibold text-[var(--accent-brass)]">Open group</p>
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {active && active.members.length < GROUP_MIN_MEMBERS && (
            <p className="mt-3 text-xs text-[var(--ink-muted)]">
              Invite at least one friend so this circle reaches {GROUP_MIN_MEMBERS} members.
            </p>
          )}
        </section>
      </div>
    </AppShell>
  );
}
