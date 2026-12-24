"use client";

import Link from "next/link";
import { ArchiveCalendar } from "@/components/ArchiveCalendar";
import { AppShell } from "@/components/AppShell";

export function ArchiveView() {
  return (
    <AppShell>
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="font-serif text-[length:var(--text-2xl)]">Daily 5 Archive</h1>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            Every free Daily 5 from the archive start through today. The same calendar lives on your{" "}
            <Link href="/profile" className="text-[var(--accent-emerald)]">
              Naturalist Profile
            </Link>
            .
          </p>
        </div>
        <ArchiveCalendar heading="Browse by month" />
      </div>
    </AppShell>
  );
}
