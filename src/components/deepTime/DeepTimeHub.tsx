"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { deepTimePackSpecies, DEEP_TIME_COUNT } from "@/data/deepTime";
import { todayIso } from "@/domain/daily";
import { DEEP_TIME_PACKS, deepTimePuzzleNumber } from "@/domain/deepTime";
import { readDeepTimeRun, readPracticeBest } from "@/lib/deepTimeStorage";

function subscribe(listener: () => void) {
  window.addEventListener("biotap-storage", listener);
  return () => window.removeEventListener("biotap-storage", listener);
}

export function DeepTimeHub() {
  const today = todayIso();
  const snapshot = useSyncExternalStore(
    subscribe,
    () =>
      JSON.stringify({
        dailyDone: Boolean(readDeepTimeRun(today)),
        best: Object.fromEntries(DEEP_TIME_PACKS.map((pack) => [pack.id, readPracticeBest(pack.id)])),
      }),
    () => JSON.stringify({ dailyDone: false, best: {} }),
  );
  const { dailyDone, best } = JSON.parse(snapshot) as { dailyDone: boolean; best: Record<string, number | null> };

  return (
    <div className="deep-time-page ds-stack" data-testid="deep-time-hub">
      <p className="ds-kicker">Deep Time · Practice</p>
      <h1 className="font-serif text-3xl">Choose a time</h1>
      <p className="text-[var(--ink-secondary)]">
        Practice rounds don&apos;t affect your daily score. Each era shows Earth as it was then.
      </p>

      <Link href="/deep-time/play" className="deep-time-home-card" data-testid="deep-time-daily-card">
        <img src="/deep-time/globes/76ma.png" alt="" />
        <span className="min-w-0 flex-1">
          <span className="ds-kicker">Daily · mixed eras</span>
          <span className="mt-1 block font-serif text-xl">Today&apos;s Lost Worlds</span>
          <span className="block text-xs text-[var(--ink-muted)]">
            Day {deepTimePuzzleNumber(today)} · 5 species across deep time
          </span>
        </span>
        <span className="text-sm font-semibold text-[var(--accent-brass)]">{dailyDone ? "Review →" : "Play →"}</span>
      </Link>

      <div className="deep-time-pack-grid">
        {DEEP_TIME_PACKS.map((pack) => (
          <Link
            key={pack.id}
            href={`/deep-time/play?mode=practice&pack=${pack.id}`}
            className="ds-card block p-3"
            data-testid={`deep-time-pack-${pack.id}`}
          >
            <img src={`/deep-time/globes/${pack.slice}.png`} alt="" width={84} height={84} className="mx-auto" />
            <div className="mt-2 font-serif text-lg leading-tight">{pack.title}</div>
            <div className="mt-1 text-xs leading-snug text-[var(--ink-muted)]">{pack.span}</div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="deep-time-chip">{deepTimePackSpecies(pack.id).length} species</span>
              {best[pack.id] != null ? (
                <span className="text-[11px] text-[var(--accent-brass)]">Best {best[pack.id]}</span>
              ) : null}
            </div>
          </Link>
        ))}
      </div>

      <div className="ds-card p-3">
        <div className="flex justify-between text-xs text-[var(--ink-muted)]">
          <span className="ds-kicker" style={{ color: "var(--ink-muted)" }}>
            Geologic time
          </span>
          <span>millions of years ago</span>
        </div>
        <div className="mt-2 flex h-2.5 overflow-hidden rounded-full border border-[var(--border-subtle)]">
          <span style={{ flex: 51, background: "#6f5a8a" }} />
          <span style={{ flex: 56, background: "#4f8a7a" }} />
          <span style={{ flex: 79, background: "#7a9a4a" }} />
          <span style={{ flex: 63, background: "#b39a62" }} />
          <span style={{ flex: 3, background: "#E5B35C" }} />
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-[var(--ink-muted)]">
          <span>252</span>
          <span>201</span>
          <span>145</span>
          <span>66</span>
          <span>2.6</span>
          <span>Now</span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
          Dinosaurs lived across the Triassic, Jurassic and Cretaceous. The Ice Age is a thin sliver at the very end.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href="/deep-time/shelf" className="ds-btn-ghost">
          Fossil Shelf · {DEEP_TIME_COUNT}
        </Link>
        <Link href="/deep-time/archive" className="ds-btn-ghost">
          Prior Days
        </Link>
      </div>
    </div>
  );
}
