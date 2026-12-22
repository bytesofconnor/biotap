"use client";

import Link from "next/link";
import { SPECIES_CATALOG } from "@/data";
import { todayIso } from "@/domain/daily";
import type { AtlasEntry, RunResult } from "@/domain/types";
import { aggregateRealmMastery, blindSpotRealm, buildFieldLog, type LogTier } from "@/lib/progress/mastery";

const TIER_COLOR: Record<LogTier, string> = {
  future: "rgba(255,255,255,.04)",
  missed: "rgba(255,255,255,.06)",
  low: "rgba(74,222,128,.22)",
  mid: "rgba(74,222,128,.5)",
  high: "#4ade80",
  gold: "#e6a84c",
};

export function RealmMasteryCard({ atlas }: { atlas: AtlasEntry[] }) {
  const rows = aggregateRealmMastery(SPECIES_CATALOG, atlas);
  const blind = blindSpotRealm(rows);
  return (
    <section className="topo-card rounded-[24px] p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs tracking-[0.16em] text-[#9aaba3]">REALM MASTERY</p>
        {blind && <p className="text-xs text-[#e6a84c]">Blind spot: {blind.label}</p>}
      </div>
      <div className="mt-3 space-y-1">
        {rows.map((row) => {
          const width = row.total === 0 ? 0 : Math.round((row.discovered / row.total) * 100);
          const mastered = (row.avgAccuracy ?? 0) >= 85;
          return (
            <div key={row.realm} className="group flex min-h-11 items-center gap-2 text-sm">
              <span className="w-[7.2rem] shrink-0 text-[#d5e0da]">{row.label}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/8">
                <span
                  className={`block h-full ${mastered ? "bg-[#e6a84c]" : "bg-[#4ade80]"}`}
                  style={{ width: `${width}%` }}
                />
              </span>
              <span className="tabular w-12 text-right text-xs text-[#c5d2cb]">
                {row.discovered}/{row.total}
              </span>
              <span className="tabular w-14 text-right text-xs text-[#9aaba3]">
                {row.avgAccuracy === null ? "avg —" : `avg ${row.avgAccuracy}%`}
              </span>
              <Link
                href={row.practiceHref}
                className={`inline-flex min-h-11 items-center text-xs text-[#e6a84c] ${
                  blind?.realm === row.realm ? "" : "md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                }`}
              >
                Practice →
              </Link>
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
    <section className="topo-card mt-5 rounded-[24px] p-4">
      <h2 className="font-serif text-2xl">30-Day Field Log</h2>
      <div className="mt-3 grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1.5 md:grid-cols-[repeat(30,minmax(0,1fr))]">
        {days.map((day) => (
          <div
            key={day.dateISO}
            title={`${day.dateISO}${day.score !== undefined ? ` · ${day.score} pts` : ""}`}
            className={`aspect-square rounded-[6px] ${day.isToday ? "outline outline-[1.5px] outline-[#f4efe4]" : ""}`}
            style={{ background: TIER_COLOR[day.tier] }}
          />
        ))}
      </div>
      <p className="mt-3 text-xs text-[#9aaba3]">
        ▪ missed ▪ &lt;500 ▪ 500+ ▪ 700+ ▪ 850+ gold
      </p>
      <p className="mt-1 text-sm text-[#d5e0da]">
        Played {played} of the last 30 days · best {best || "—"}
      </p>
    </section>
  );
}
