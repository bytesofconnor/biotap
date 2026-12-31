"use client";

import Link from "next/link";
import { SPECIES_CATALOG } from "@/data";
import { todayIso } from "@/domain/daily";
import type { AtlasEntry, RunResult } from "@/domain/types";
import { aggregateRealmMastery, blindSpotRealm, buildFieldLog, type LogTier } from "@/lib/progress/mastery";

const TIER_COLOR: Record<LogTier, string> = {
  future: "rgba(255,255,255,.04)",
  missed: "#1B2C23",
  low: "rgba(74,222,128,.22)",
  mid: "rgba(74,222,128,.5)",
  high: "#4ade80",
  gold: "#e6a84c",
};

const LEGEND: Array<{ tier: LogTier; label: string }> = [
  { tier: "missed", label: "missed" },
  { tier: "low", label: "<500" },
  { tier: "mid", label: "500+" },
  { tier: "high", label: "700+" },
  { tier: "gold", label: "850+ gold" },
];

export function RealmMasteryCard({ atlas }: { atlas: AtlasEntry[] }) {
  const rows = aggregateRealmMastery(SPECIES_CATALOG, atlas);
  const blind = blindSpotRealm(rows);
  return (
    <section className="topo-card rounded-[var(--radius-card)] p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">REALM MASTERY</h2>
        {blind && <p className="text-xs text-[var(--accent-brass)]">Blind spot: {blind.label}</p>}
      </div>
      <div className="mt-3 space-y-1">
        {rows.map((row) => {
          const width = row.total === 0 ? 0 : Math.round((row.discovered / row.total) * 100);
          const mastered = (row.avgAccuracy ?? 0) >= 85;
          const showPractice = blind?.realm === row.realm;
          return (
            <div key={row.realm} className="realm-row min-h-11 text-sm">
              <span className="text-[var(--ink-secondary)]">{row.label}</span>
              <span
                className="h-2 overflow-hidden rounded-full border border-[var(--track-border)] bg-[var(--track-bg)]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={row.total}
                aria-valuenow={row.discovered}
                aria-label={`${row.label} mastery: ${row.discovered} of ${row.total} species`}
              >
                <span
                  className={`block h-full ${mastered ? "bg-[var(--accent-brass)]" : "bg-[var(--accent-emerald)]"}`}
                  style={{ width: `${width}%` }}
                />
              </span>
              <span className="tnum text-right text-xs text-[var(--ink-secondary)]">
                {row.discovered}/{row.total}
              </span>
              <span className="flex items-center justify-end gap-2">
                <span className="tnum text-xs text-[var(--ink-muted)]">
                  {row.avgAccuracy === null ? "No plays yet" : `avg ${row.avgAccuracy}%`}
                </span>
                {showPractice ? (
                  <Link href={row.practiceHref} className="inline-flex min-h-11 items-center text-xs text-[var(--accent-brass)]">
                    Practice →
                  </Link>
                ) : (
                  <span className="inline-flex min-h-11 w-[4.5rem]" aria-hidden />
                )}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function FieldLogStrip({ runs }: { runs: RunResult[] }) {
  const today = todayIso();
  const log = runs
    .filter((run) => run.mode === "daily" || run.mode === "archive")
    .map((run) => ({ dateISO: run.date, score: run.totalScore, completed: true }));
  const days = buildFieldLog(today, 30, log);
  const played = days.filter((day) => day.tier !== "missed" && day.tier !== "future").length;
  const best = Math.max(0, ...days.map((day) => day.score ?? 0));

  return (
    <section className="topo-card mt-5 rounded-[var(--radius-card)] p-4">
      <h2 className="font-serif text-[length:var(--text-lg)]">30-Day Field Log</h2>
      <div className="mt-3 grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1.5 md:grid-cols-[repeat(30,minmax(0,1fr))]">
        {days.map((day) => (
          <div
            key={day.dateISO}
            title={`${day.dateISO}${day.score !== undefined ? ` · ${day.score} pts` : ""}`}
            className={`aspect-square rounded-[6px] border border-[var(--track-border)] ${day.isToday ? "outline outline-[1.5px] outline-[#f4efe4]" : ""}`}
            style={{ background: TIER_COLOR[day.tier] }}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-3 text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">
        {LEGEND.map((item) => (
          <li key={item.tier} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-[3px] border border-[var(--track-border)]"
              style={{ background: TIER_COLOR[item.tier] }}
              aria-hidden
            />
            {item.label}
          </li>
        ))}
      </ul>
      <p className="mt-1 text-sm text-[var(--ink-secondary)]">
        Played {played} of the last 30 days · best {best || "—"}
      </p>
    </section>
  );
}
