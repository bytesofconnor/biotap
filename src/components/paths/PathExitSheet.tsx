"use client";

import Link from "next/link";
import { AccessibleDialog } from "@/components/AccessibleDialog";
import { ModalCloseButton } from "@/components/ModalCloseButton";

type Props = {
  open: boolean;
  onClose: () => void;
  backHref: string;
  backLabel?: string;
};

export function PathExitSheet({ open, onClose, backHref, backLabel = "Leave lesson" }: Props) {
  if (!open) return null;
  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      labelledBy="path-exit-title"
      className="relative z-10 w-full max-w-lg max-h-[85dvh] overflow-auto rounded-t-[24px] border border-[var(--border-default)] bg-[var(--surface-elevated)] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-[var(--radius-card)]"
    >
      <div data-testid="path-exit-sheet" className="mx-auto w-full max-w-lg">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
              LEAVE PATH
            </p>
            <h2 id="path-exit-title" className="font-serif mt-1 text-xl text-[var(--ink-primary)]">
              Pause this lesson?
            </h2>
          </div>
          <ModalCloseButton onClick={onClose} />
        </div>
        <p className="text-sm text-[var(--ink-secondary)]">
          Progress already saved stays on your device. Leaving never writes Daily runs or streak data.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <Link
            href={backHref}
            className="btn-primary inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-semibold"
          >
            {backLabel}
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm"
          >
            Keep playing
          </button>
        </div>
      </div>
    </AccessibleDialog>
  );
}
