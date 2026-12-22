"use client";

import Link from "next/link";
import { TopNav } from "@/components/TopNav";
import { priorDates, todayIso } from "@/domain/daily";
import { formatDisplayDate } from "@/lib/hub";

export function ArchiveView() {
  const today = todayIso();
  const dates = priorDates(today, 14);

  return (
    <div className="min-h-[100dvh] overflow-x-hidden pb-12">
      <TopNav />
      <main className="mx-auto w-full max-w-3xl px-4 md:px-6">
        <h1 className="font-serif text-4xl">Prior Days</h1>
        <p className="mt-2 text-sm text-[#b7c6be]">Replay any of the last two weeks of Daily 5 globes.</p>
        <div className="mt-5 space-y-2">
          {dates.map((date) => (
            <Link
              key={date}
              href={`/play?date=${date}`}
              className="topo-card flex items-center justify-between rounded-2xl px-4 py-3 hover:border-[#e6a84c]/30"
            >
              <span className="font-serif text-xl">{formatDisplayDate(date)}</span>
              <span className="text-sm text-[#e6a84c]">Play →</span>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
