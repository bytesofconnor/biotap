"use client";

import Link from "next/link";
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
  if (!open) return null;

  const days = archiveDays(todayIso(), runs, 7);

  return (
    <div className="safe-pad-bottom fixed inset-0 z-40 flex items-end justify-center bg-[#060b0f]/72 p-4 sm:items-center">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Close prior days" onClick={onClose} />
      <div className="topo-card relative z-10 w-full max-w-lg rounded-[28px] p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] tracking-[0.18em] text-[#e6a84c]">ARCHIVE</p>
            <h2 className="font-serif mt-1 text-3xl text-white">Prior Days</h2>
            <p className="mt-1 text-sm text-[#b7c6be]">Play any of the last 7 Daily 5 globes.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/10 px-3 py-1 text-sm text-[#d5e0da]"
          >
            Close
          </button>
        </div>
        <div className="mt-4 space-y-2">
          {days.map((day) => (
            <Link
              key={day.date}
              href={`/play?date=${day.date}`}
              className="flex items-center justify-between rounded-2xl border border-white/8 bg-black/20 px-4 py-3 hover:border-[#e6a84c]/35"
            >
              <span>
                <span className="block font-serif text-lg text-white">{formatDisplayDate(day.date)}</span>
                <span className="text-xs tracking-[0.12em] text-[#9aaba3]">BIOTAP #{day.puzzleNumber}</span>
              </span>
              <span className="text-right text-sm">
                {day.completed ? (
                  <>
                    <span className="block text-[#4ad691]">✓ {day.score}</span>
                    <span className="text-xs text-[#9aaba3]">Replay</span>
                  </>
                ) : (
                  <span className="text-[#e6a84c]">Play →</span>
                )}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
