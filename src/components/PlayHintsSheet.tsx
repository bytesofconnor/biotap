"use client";

import { useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useModalFocus } from "@/lib/a11y/useModalFocus";

type Props = {
  open: boolean;
  deductionHints: number;
  maxHints: number;
  habitatHint: string;
  earthForceLabel: string;
  onRevealHint: () => void;
  onClose: () => void;
};

export function PlayHintsSheet({
  open,
  deductionHints,
  maxHints,
  habitatHint,
  earthForceLabel,
  onRevealHint,
  onClose,
}: Props) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  useModalFocus(open, onClose, panelRef);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[80]" data-testid="play-hints-sheet-root">
      <button
        type="button"
        data-testid="play-hints-backdrop"
        aria-label="Close hints"
        tabIndex={-1}
        className="pointer-events-auto absolute inset-x-0 top-0 bottom-[calc(5.35rem+env(safe-area-inset-bottom))] cursor-pointer bg-[rgba(0,0,0,0.6)]"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        data-testid="hint-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="play-hints-sheet pointer-events-auto absolute inset-x-0 z-[81] flex max-h-[min(78dvh,calc(100dvh-6.5rem))] flex-col overflow-hidden rounded-t-[20px] border border-white/12 bg-[var(--surface-card)] pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_rgba(0,0,0,0.5)]"
      >
        <div className="flex shrink-0 flex-col items-center pt-2">
          <span className="h-1 w-9 rounded-full bg-white/30" aria-hidden />
        </div>
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/12 bg-[var(--surface-card)] px-4 pb-2 pt-2">
          <h2 id={titleId} className="font-serif text-lg text-white">
            Hints
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close hints"
            className="btn-ghost inline-flex h-11 min-h-11 w-11 min-w-11 cursor-pointer items-center justify-center rounded-full text-lg text-[var(--ink-primary)]"
          >
            ×
          </button>
        </div>
        <div
          tabIndex={0}
          role="region"
          aria-label="Hint details"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 text-left"
        >
          {deductionHints >= 1 && <p className="mt-1 text-sm text-[var(--ink-primary)]">{habitatHint}</p>}
          {deductionHints >= 2 && (
            <p className="mt-2 text-sm text-[var(--accent-brass)]">Earth Force · {earthForceLabel}</p>
          )}
          {deductionHints < maxHints && (
            <button
              type="button"
              className="btn-ghost mt-3 inline-flex min-h-11 cursor-pointer items-center whitespace-nowrap rounded-full px-3 py-1.5 text-sm"
              onClick={onRevealHint}
            >
              {deductionHints === 0 ? "Habitat hint (−10 pts)" : "Earth Force hint (−15 pts)"}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
