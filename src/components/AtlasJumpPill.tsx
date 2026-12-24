"use client";

import { jumpPillLabel } from "@/lib/atlas/fieldGuideCopy";

type Props = {
  visible: boolean;
  discoveredCount: number;
  onJump: () => void;
};

export function AtlasJumpPill({ visible, discoveredCount, onJump }: Props) {
  if (!visible) return null;
  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4 lg:hidden"
      style={{ bottom: "max(12px, env(safe-area-inset-bottom))" }}
    >
      <button
        type="button"
        data-testid="atlas-jump-pill"
        onClick={onJump}
        className="pointer-events-auto inline-flex min-h-11 max-w-full cursor-pointer items-center justify-center rounded-full border border-[var(--border-accent)] bg-[var(--accent-brass)] px-4 text-sm font-semibold text-[var(--ink-on-brass)] shadow-[0_10px_28px_rgba(0,0,0,0.38)]"
      >
        {jumpPillLabel(discoveredCount)}
      </button>
    </div>
  );
}
