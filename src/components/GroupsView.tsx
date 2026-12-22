"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { AppShell } from "@/components/AppShell";
import { GoogleSignInCard } from "@/components/GoogleSignInCard";
import { GROUP_MAX_MEMBERS, GROUP_MIN_MEMBERS, groupCapacityLabel } from "@/domain/groups";
import {
  createLocalGroup,
  EMPTY_LOCAL_GROUPS,
  inviteLinkFor,
  joinLocalGroup,
  loadLocalGroups,
} from "@/lib/localGroups";
import { convexConfigured } from "@/lib/storage";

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
  const groups = useSyncExternalStore(subscribeGroups, loadLocalGroups, () => EMPTY_LOCAL_GROUPS);
  const [name, setName] = useState("Dawn Chorus");
  const joinFromUrl = useSyncExternalStore(subscribeLocation, readJoinCode, () => "");
  const [codeOverride, setCodeOverride] = useState<string | null>(null);
  const code = codeOverride ?? joinFromUrl;
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const origin = useSyncExternalStore(subscribeLocation, readOrigin, () => "");
  const live = convexConfigured();
  const previewNote = live
    ? "Live Convex sync is configured. Groups still preview locally until Google sign-in is completed."
    : "Local preview mode: create a group, copy the invite link, and join on this device. Live Convex sync starts when NEXT_PUBLIC_CONVEX_URL is set.";

  const active = useMemo(() => groups[0] ?? null, [groups]);

  return (
    <AppShell>
      <div className="flex flex-col gap-5">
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

        <GoogleSignInCard />

        <section className="grid gap-4 md:grid-cols-2">
          <form
            className="topo-card rounded-[24px] p-5"
            onSubmit={(event) => {
              event.preventDefault();
              setError(null);
              try {
                createLocalGroup(name);
              } catch (caught) {
                setError(caught instanceof Error ? caught.message : "Could not create group.");
              }
            }}
          >
            <h2 className="font-serif text-xl">Create a group</h2>
            <label className="mt-3 block text-sm text-[var(--ink-secondary)]">
              Group name
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-2 w-full rounded-xl border border-white/15 bg-black/20 px-3 py-2 text-[var(--ink-primary)]"
              />
            </label>
            <button type="submit" className="btn-primary mt-4 inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-5 py-2 text-sm">
              Create free group
            </button>
          </form>

          <form
            className="topo-card rounded-[24px] p-5"
            onSubmit={(event) => {
              event.preventDefault();
              setError(null);
              try {
                joinLocalGroup(code);
              } catch (caught) {
                setError(caught instanceof Error ? caught.message : "Could not join group.");
              }
            }}
          >
            <h2 className="font-serif text-xl">Join with invite code</h2>
            <label className="mt-3 block text-sm text-[var(--ink-secondary)]">
              Invite code
              <input
                value={code}
                onChange={(event) => setCodeOverride(event.target.value)}
                className="mt-2 w-full rounded-xl border border-white/15 bg-black/20 px-3 py-2 uppercase tracking-[0.16em] text-[var(--ink-primary)]"
              />
            </label>
            <button type="submit" className="btn-ghost mt-4 inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-5 py-2 text-sm">
              Join group
            </button>
          </form>
        </section>

        {error && <p className="text-sm text-[#e6a84c]">{error}</p>}

        <section className="topo-card rounded-[24px] p-5">
          <h2 className="font-serif text-xl">Your groups</h2>
          {groups.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--ink-muted)]">No groups yet. Create one to generate an invite link.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {groups.map((group) => (
                <li key={group.id} className="rounded-2xl border border-[var(--border-subtle)] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-serif text-lg">{group.name}</p>
                      <p className="text-xs tracking-[0.08em] text-[var(--ink-muted)]">
                        {groupCapacityLabel(group.members.length)}
                      </p>
                    </div>
                    <p className="tnum text-sm text-[var(--accent-brass)]">{group.inviteCode}</p>
                  </div>
                  <p className="mt-2 break-all text-xs text-[var(--ink-secondary)]">{inviteLinkFor(group.inviteCode, origin)}</p>
                  <button
                    type="button"
                    className="btn-ghost mt-3 inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm"
                    onClick={() => {
                      void navigator.clipboard.writeText(inviteLinkFor(group.inviteCode, origin));
                      setCopied(group.id);
                    }}
                  >
                    {copied === group.id ? "Invite copied" : "Copy invite link"}
                  </button>
                  <ul className="mt-3 space-y-1 text-sm text-[var(--ink-secondary)]">
                    {group.members.map((member) => (
                      <li key={member.userId}>
                        {member.displayName} · {member.role}
                      </li>
                    ))}
                  </ul>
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
