"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { addDays, todayIso } from "@/domain/daily";
import { deepTimePuzzleNumber } from "@/domain/deepTime";
import { readDeepTimeRun } from "@/lib/deepTimeStorage";

function subscribe(listener: () => void) {
  window.addEventListener("biotap-storage", listener);
  return () => window.removeEventListener("biotap-storage", listener);
}

export function DeepTimeArchive() {
  const today = todayIso();
  const days = Array.from({ length: 14 }, (_, index) => addDays(today, -(index + 1)));
  const snapshot = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(Object.fromEntries(days.map((date) => [date, readDeepTimeRun(date)?.totalScore ?? null]))),
    () => "{}",
  );
  const scores = JSON.parse(snapshot) as Record<string, number | null>;

  return (
    <div className="deep-time-page ds-stack" data-testid="deep-time-archive">
      <p className="ds-kicker">Deep Time</p>
      <h1 className="font-serif text-3xl">Prior Days</h1>
      <p className="text-[var(--ink-secondary)]">Replay a past Lost Worlds expedition. Archive days stay free.</p>
      {days.map((date) => (
        <Link key={date} href={`/deep-time/play?date=${date}`} className="ds-card flex items-center justify-between p-3">
          <span>
            <span className="block font-semibold">Lost Worlds #{deepTimePuzzleNumber(date)}</span>
            <span className="text-xs text-[var(--ink-muted)]">{date}</span>
          </span>
          <span className="text-sm text-[var(--accent-brass)]">
            {scores[date] != null ? `${scores[date]} / 1,000` : "Play →"}
          </span>
        </Link>
      ))}
    </div>
  );
}
