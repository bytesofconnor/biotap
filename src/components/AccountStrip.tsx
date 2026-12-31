"use client";

import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import { useSignOut } from "@/components/auth/SignOutProvider";
import { FieldActionButton } from "@/components/field/FieldActionButton";
import { useFieldToast } from "@/components/field/fieldToast";
import { DISPLAY_NAME_MAX, saveDisplayName } from "@/lib/storage";
import { convexConfigured } from "@/lib/storage";

function LiveAccountStrip() {
  const { isAuthenticated } = useConvexAuth();
  const { requestSignOut, signingOut } = useSignOut();
  const current = useQuery(api.users.currentUser, isAuthenticated ? {} : "skip");
  const updateName = useMutation(api.users.updateAccountDisplayName);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const { showToast } = useFieldToast();

  if (!isAuthenticated || !current) return null;

  return (
    <section
      className="topo-card rounded-[var(--radius-card)] p-4"
      data-testid="account-strip"
      aria-labelledby="account-strip-title"
    >
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p id="account-strip-title" className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)] uppercase">
            Field Dossier
          </p>
          {editing ? (
            <form
              className="mt-2 flex min-w-0 flex-wrap items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                setPending(true);
                void updateName({ displayName: draft })
                  .then((name) => {
                    saveDisplayName(name);
                    setEditing(false);
                    showToast({ message: "Name saved", tone: "success" });
                  })
                  .catch((caught: unknown) => {
                    showToast({
                      message: caught instanceof Error ? caught.message : "Could not save that name.",
                      tone: "error",
                    });
                  })
                  .finally(() => setPending(false));
              }}
            >
              <label className="sr-only" htmlFor="account-display-name">
                Display name
              </label>
              <input
                id="account-display-name"
                value={draft}
                maxLength={DISPLAY_NAME_MAX}
                onChange={(event) => setDraft(event.target.value)}
                className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--border-control)] bg-black/20 px-3 text-[var(--ink-primary)]"
              />
              <FieldActionButton
                type="submit"
                idleLabel="Save"
                pendingLabel="Saving…"
                successLabel="Saved"
                phase={pending ? "pending" : "idle"}
                disabled={pending}
              />
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
              >
                Cancel
              </button>
            </form>
          ) : (
            <p className="mt-1 truncate font-serif text-[length:var(--text-xl)] text-[var(--ink-primary)]">{current.displayName}</p>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {!editing ? (
          <button
            type="button"
            onClick={() => {
              setDraft(current.displayName);
              setEditing(true);
            }}
            className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
          >
            Edit name
          </button>
        ) : null}
        <FieldActionButton
          variant="ghost"
          idleLabel="Sign out"
          pendingLabel="Signing out…"
          successLabel="Signed out"
          data-testid="account-sign-out"
          disabled={signingOut}
          onAction={() => {
            requestSignOut();
          }}
        />
      </div>
    </section>
  );
}

export function AccountStrip() {
  if (!convexConfigured()) return null;
  return <LiveAccountStrip />;
}
