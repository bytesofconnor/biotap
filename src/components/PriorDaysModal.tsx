"use client";

import Link from "next/link";
import { AccessibleDialog } from "@/components/AccessibleDialog";
import { ModalCloseButton } from "@/components/ModalCloseButton";
import { archiveDays } from "@/domain/archive";
import { todayIso } from "@/domain/daily";
import { formatDisplayDate } from "@/lib/hub";
import { usePlayerStore } from "@/lib/player-store";

type Props = {
  open: boolean;
  onClose: () => void;
};

export function PriorDaysModal({ open, onClose }: Props) {
  const { runs } = usePlayerStore();
  const days = archiveDays(todayIso(), runs, 7);

  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      labelledBy="prior-days-title"
      describedBy="prior-days-desc"
      className="topo-card relative z-10 w-full max-w-lg rounded-[var(--radius-card)] p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--accent-brass)]">ARCHIVE</p>
          <h2 id="prior-days-title" className="font-serif mt-1 text-3xl text-white">
            Prior Days
          </h2>
          <p id="prior-days-desc" className="mt-1 text-sm text-[var(--ink-secondary)]">
            Play any of the last 7 Daily 5 globes. The full calendar is on Profile.
          </p>
        </div>
        <ModalCloseButton onClick={onClose} />
      </div>
      <div className="mt-4 space-y-2">
        {days.map((day) => (
          <Link
            key={day.date}
            href={`/play/daily?date=${day.date}`}
            className="card-interactive flex items-center justify-between rounded-2xl px-4 py-3"
          >
            <span>
              <span className="block font-serif text-lg text-white">{formatDisplayDate(day.date)}</span>
              <span className="tnum text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-muted)]">
                WALLACEA #{day.puzzleNumber}
              </span>
            </span>
            <span className="text-right text-sm">
              {day.completed ? (
                <>
                  <span className={`tnum block ${day.caughtUpLater ? "text-[var(--accent-brass)]" : "text-[var(--accent-emerald)]"}`}>
                    ✓ {day.score}
                  </span>
                  <span className="text-[length:var(--text-xs)] text-[var(--ink-muted)]">
                    {day.caughtUpLater ? "Caught up later" : "Replay"}
                  </span>
                </>
              ) : (
                <span className="text-[var(--accent-brass)]">Play →</span>
              )}
            </span>
          </Link>
        ))}
      </div>
    </AccessibleDialog>
  );
}
