"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { AppShell } from "@/components/AppShell";
import { GROUP_MIN_MEMBERS, groupCapacityLabel, normalizeInviteCode } from "@/domain/groups";
import {
  EMPTY_LOCAL_GROUPS,
  findLocalGroup,
  inviteLinkFor,
  loadLocalGroups,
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
  const groups = useSyncExternalStore(subscribeGroups, loadLocalGroups, () => EMPTY_LOCAL_GROUPS);
  const origin = useSyncExternalStore(subscribeLocation, readOrigin, () => "");
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const group = findLocalGroup(code, groups);
  const [copied, setCopied] = useState(false);
  const inviteCode = group?.inviteCode ?? normalizeInviteCode(code);
  const inviteUrl = inviteLinkFor(inviteCode, origin);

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
            <h1 className="font-serif mt-1 text-[length:var(--text-2xl)]">Group not on this device</h1>
            <p className="mt-2 max-w-2xl text-sm text-[var(--ink-secondary)]">
              This circle is saved locally for now. Create it here, or join with the invite code if it already exists on
              this device.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/groups"
                className="btn-primary inline-flex min-h-11 cursor-pointer items-center rounded-full px-5 py-2 text-sm"
              >
                Back to groups
              </Link>
              {inviteCode && (
                <Link
                  href={`/groups?join=${inviteCode}`}
                  className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-5 py-2 text-sm"
                >
                  Join with this code
                </Link>
              )}
            </div>
          </section>
        ) : (
          <>
            <section className="topo-card rounded-[28px] p-[var(--pad-card)]">
              <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
                FREE PRIVATE GROUP
              </p>
              <h1 className="font-serif mt-1 break-words text-[length:var(--text-2xl)]">{group.name}</h1>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">{groupCapacityLabel(group.members.length)}</p>
              {group.members.length < GROUP_MIN_MEMBERS && (
                <p className="mt-2 text-xs text-[var(--ink-muted)]">
                  Invite at least one friend so this circle reaches {GROUP_MIN_MEMBERS} members.
                </p>
              )}
            </section>

            <section className="topo-card rounded-[24px] p-5">
              <h2 className="font-serif text-xl">Invite</h2>
              <p className="mt-3 text-xs tracking-[0.08em] text-[var(--ink-muted)]">Invite code</p>
              <p className="tnum mt-1 text-lg text-[var(--accent-brass)]">{group.inviteCode}</p>
              <p className="mt-3 text-xs tracking-[0.08em] text-[var(--ink-muted)]">Share link</p>
              <p className="mt-1 break-all text-sm text-[var(--ink-secondary)]">{inviteUrl}</p>
              <button
                type="button"
                className="btn-ghost mt-4 inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 py-2 text-sm"
                onClick={() => {
                  void copyInvite();
                }}
              >
                {copied ? "Invite copied" : "Copy invite link"}
              </button>
            </section>

            <section className="topo-card rounded-[24px] p-5">
              <h2 className="font-serif text-xl">Members</h2>
              <ul className="mt-3 space-y-2 text-sm text-[var(--ink-secondary)]">
                {group.members.map((member) => (
                  <li key={member.userId} className="rounded-2xl border border-[var(--border-subtle)] px-4 py-3">
                    {member.displayName} · {member.role}
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
