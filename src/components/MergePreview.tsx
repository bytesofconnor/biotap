"use client";

import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useState, useSyncExternalStore } from "react";
import { FieldActionButton } from "@/components/field/FieldActionButton";
import { useFieldToast } from "@/components/field/fieldToast";
import { api } from "../../convex/_generated/api";
import {
  collectGuestClaimPayload,
  dismissMergePreview,
  isGuestClaimedLocally,
  isMergePreviewDismissed,
  localGuestHasProgress,
  markGuestClaimed,
} from "@/lib/guestProgress";
import { getPlayerKey, convexConfigured } from "@/lib/storage";

function subscribe(listener: () => void): () => void {
  window.addEventListener("biotap-storage", listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener("biotap-storage", listener);
    window.removeEventListener("storage", listener);
  };
}

function readGuestKey(): string {
  return getPlayerKey();
}

function LiveMergePreview() {
  const { isAuthenticated } = useConvexAuth();
  const guestId = useSyncExternalStore(subscribe, readGuestKey, () => "");
  const claimStatus = useQuery(
    api.users.guestClaimStatus,
    isAuthenticated && guestId ? { guestId } : "skip",
  );
  const claim = useMutation(api.users.claimGuestProgress);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const { showToast } = useFieldToast();
  const hasLocal = useSyncExternalStore(subscribe, localGuestHasProgress, () => false);
  const dismissed = useSyncExternalStore(
    subscribe,
    () => (guestId ? isMergePreviewDismissed(guestId) || isGuestClaimedLocally(guestId) : true),
    () => true,
  );

  if (!isAuthenticated || !guestId || !hasLocal || dismissed || done) return null;
  if (claimStatus?.claimed) return null;

  return (
    <section
      className="topo-card rounded-[var(--radius-card)] p-4"
      data-testid="merge-preview"
      aria-labelledby="merge-preview-title"
    >
      <h2 id="merge-preview-title" className="font-serif text-[length:var(--text-lg)]">
        Bring this device&apos;s progress along?
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        Your Field Dossier can keep the stronger streak, atlas finds, and past runs from this notebook.
        Official Daily 5 finishes already saved to your account stay as they were.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <FieldActionButton
          idleLabel="Bring progress along"
          pendingLabel="Bringing progress along…"
          successLabel="Progress brought along"
          phase={pending ? "pending" : "idle"}
          disabled={pending}
          onAction={async () => {
            setPending(true);
            const payload = collectGuestClaimPayload();
            try {
              await claim(payload);
              markGuestClaimed(payload.guestId);
              setDone(true);
              showToast({ message: "Progress brought along", tone: "success" });
            } catch (caught) {
              showToast({
                message: caught instanceof Error ? caught.message : "Could not bring that progress along.",
                tone: "error",
              });
              throw caught;
            } finally {
              setPending(false);
            }
          }}
        />
        <button
          type="button"
          onClick={() => dismissMergePreview(guestId)}
          className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
        >
          Keep this device separate
        </button>
      </div>
    </section>
  );
}

export function MergePreview() {
  if (!convexConfigured()) return null;
  return <LiveMergePreview />;
}
