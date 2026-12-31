"use client";

import Link from "next/link";
import { ArchiveCalendar } from "@/components/ArchiveCalendar";
import { AppShell } from "@/components/AppShell";

export function ArchiveView() {
  return (
    <AppShell>
      <div className="ds-stack">
        <div>
          <h1 className="ds-title">Daily 5 Archive</h1>
          <p className="ds-copy mt-1">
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
