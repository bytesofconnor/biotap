"use client";

import Link from "next/link";
import type { DailyDateIssue } from "@/domain/archive";

const COPY: Record<DailyDateIssue, { title: string; body: string }> = {
  invalid: {
    title: "That Daily 5 date could not be opened",
    body: "Use a calendar day in YYYY-MM-DD form, or jump back to today's puzzle.",
  },
  "before-start": {
    title: "That day is before the Wallacea archive",
    body: "The free Daily 5 archive starts on September 1, 2026. Earlier dates are not playable.",
  },
  future: {
    title: "That Daily 5 is still in the future",
    body: "Archive days open on their local calendar date. Come back then, or play today's puzzle now.",
  },
};

export function ArchiveDateNotice({ issue }: { issue: DailyDateIssue }) {
  const copy = COPY[issue];
  return (
    <div className="relative grid h-[100dvh] place-items-center bg-[#00000f] p-4">
      <main id="main-content" tabIndex={-1} className="topo-card w-full max-w-md rounded-[var(--radius-card)] p-5">
        <p className="text-xs tracking-[0.18em] text-[var(--accent-brass)]">DAILY 5 ARCHIVE</p>
        <h1 className="font-serif mt-2 text-3xl text-white">{copy.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">{copy.body}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/play/daily" className="btn-primary inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm">
            Play Today&apos;s 5
          </Link>
          <Link href="/profile" className="btn-ghost inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm">
            Open Profile Calendar
          </Link>
        </div>
      </main>
    </div>
  );
}
