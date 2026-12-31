"use client";

import { useId, useState, type ReactNode } from "react";
import { AccessibleDialog } from "@/components/AccessibleDialog";
import { FieldActionButton } from "@/components/field/FieldActionButton";

type Props = {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "default" | "destructive";
  pendingLabel?: string;
  successLabel?: string;
  onConfirm: () => void | boolean | Promise<void | boolean>;
  onClose: () => void;
};

export function FieldConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "default",
  pendingLabel = "Working…",
  successLabel = "Done",
  onConfirm,
  onClose,
}: Props) {
  const titleId = useId();
  const descriptionId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const closeIfIdle = () => {
    if (pending) return;
    setError(null);
    onClose();
  };

  return (
    <AccessibleDialog
      open={open}
      onClose={closeIfIdle}
      labelledBy={titleId}
      describedBy={descriptionId}
      closeOnBackdrop={!pending}
      overlayClassName="field-confirm-backdrop bg-[var(--surface-backdrop)]"
      className="field-confirm-panel relative z-10 w-full max-w-md rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5"
    >
      <h2 id={titleId} className="font-serif text-xl">
        {title}
      </h2>
      <div id={descriptionId} className="mt-2 text-sm text-[var(--ink-secondary)]">
        {description}
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-[var(--accent-coral)]">
          {error}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <FieldActionButton
          variant={tone === "destructive" ? "destructive" : "primary"}
          idleLabel={confirmLabel}
          pendingLabel={pendingLabel}
          successLabel={successLabel}
          phase={pending ? "pending" : "idle"}
          disabled={pending}
          onClick={() => {
            if (pending) return;
            setPending(true);
            setError(null);
            void Promise.resolve()
              .then(() => onConfirm())
              .then((result) => {
                setPending(false);
                if (result === false) return;
                onClose();
              })
              .catch((caught: unknown) => {
                setPending(false);
                setError(caught instanceof Error ? caught.message : "Could not complete that action.");
              });
          }}
        />
        <button
          type="button"
          className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
          disabled={pending}
          onClick={closeIfIdle}
        >
          {cancelLabel}
        </button>
      </div>
    </AccessibleDialog>
  );
}
