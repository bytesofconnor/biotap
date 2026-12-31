"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AccessibleDialog } from "@/components/AccessibleDialog";
import { FieldActionButton } from "@/components/field/FieldActionButton";
import { useFieldToast } from "@/components/field/fieldToast";
import { ModalCloseButton } from "@/components/ModalCloseButton";
import { getSpecies } from "@/data";
import {
  ARCHIVE_START_DATE,
  addMonths,
  calendarDayStatus,
  calendarMonthCells,
  clampArchiveMonth,
  findDailyHistoryRun,
  formatArchiveDayLabel,
  formatArchiveMonthLabel,
  isCaughtUpLater,
  monthKey,
  playHrefForDate,
  type CalendarDayStatus,
} from "@/domain/archive";
import { formatShareCard, puzzleNumberForDate, todayIso } from "@/domain/daily";
import type { RunResult } from "@/domain/types";
import { formatDisplayDate } from "@/lib/hub";
import { usePlayerStore } from "@/lib/player-store";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function statusLabel(status: CalendarDayStatus, score: number | null): string {
  if (status === "before-start") return "before archive start";
  if (status === "future") return "future day";
  if (status === "today-unplayed") return "today, not played yet";
  if (status === "today-played") return `today, played, score ${score}`;
  if (status === "live-played") return `played live, score ${score}`;
  if (status === "caught-up") return `caught up later, score ${score}`;
  return "unplayed past day, free to play";
}

function cellClass(status: CalendarDayStatus, selected: boolean): string {
  const base =
    "relative flex min-h-11 min-w-0 flex-col items-center justify-center rounded-xl border px-0.5 py-1 text-center";
  if (status === "before-start" || status === "future") {
    return `${base} cursor-default border-transparent bg-transparent text-[var(--ink-muted)] opacity-40`;
  }
  const interactive = "cursor-pointer";
  if (selected) {
    return `${base} ${interactive} border-[var(--accent-brass)] bg-[var(--accent-brass-tint)] text-[var(--ink-primary)]`;
  }
  if (status === "today-unplayed" || status === "today-played") {
    return `${base} ${interactive} border-[var(--accent-emerald)] bg-[var(--accent-emerald-tint)] text-[var(--ink-primary)]`;
  }
  if (status === "live-played") {
    return `${base} ${interactive} border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--ink-primary)]`;
  }
  if (status === "caught-up") {
    return `${base} ${interactive} border-[var(--border-accent)] bg-[var(--accent-brass-tint)] text-[var(--ink-primary)]`;
  }
  return `${base} ${interactive} border-[var(--border-subtle)] bg-black/20 text-[var(--ink-secondary)]`;
}

export function ArchiveCalendar({ heading = "Daily 5 Archive" }: { heading?: string }) {
  const { runs } = usePlayerStore();
  const today = todayIso();
  const [month, setMonth] = useState(() => monthKey(today));
  const [selected, setSelected] = useState<string | null>(null);
  const visibleMonth = clampArchiveMonth(month, today);
  const startMonth = monthKey(ARCHIVE_START_DATE);
  const endMonth = monthKey(today);
  const cells = useMemo(() => calendarMonthCells(visibleMonth), [visibleMonth]);
  const selectedRun = selected ? findDailyHistoryRun(runs, selected) : undefined;
  const selectedStatus = selected ? calendarDayStatus(selected, today, runs) : null;

  return (
    <section className="topo-card rounded-[var(--radius-card)] px-1 py-2 sm:p-4" data-testid="archive-calendar">
      <div className="flex flex-wrap items-start justify-between gap-3 px-2 sm:px-0">
        <div className="min-w-0">
          <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
            FREE ARCHIVE
          </p>
          <h2 className="font-serif text-[length:var(--text-lg)] text-[var(--ink-primary)]">{heading}</h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Play any day from {formatDisplayDate(ARCHIVE_START_DATE)} through today. Catch-up plays never change your streak.
          </p>
        </div>
        <Link href="/archive" className="btn-ghost inline-flex min-h-11 items-center rounded-full px-3 text-sm">
          Full archive
        </Link>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 px-2 sm:px-0">
        <button
          type="button"
          className="btn-icon h-11 w-11 cursor-pointer rounded-full"
          aria-label="Previous month"
          disabled={visibleMonth <= startMonth}
          onClick={() => setMonth(addMonths(visibleMonth, -1))}
        >
          ‹
        </button>
        <p className="font-serif text-lg text-[var(--ink-primary)]" data-testid="archive-month-label">
          {formatArchiveMonthLabel(visibleMonth)}
        </p>
        <button
          type="button"
          className="btn-icon h-11 w-11 cursor-pointer rounded-full"
          aria-label="Next month"
          disabled={visibleMonth >= endMonth}
          onClick={() => setMonth(addMonths(visibleMonth, 1))}
        >
          ›
        </button>
      </div>

      <div
        className="mt-3 grid grid-cols-7 gap-0 sm:gap-1"
        role="grid"
        aria-label={`${formatArchiveMonthLabel(visibleMonth)} Daily 5 calendar`}
      >
        <div role="row" className="contents">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              role="columnheader"
              className="py-1 text-center text-[length:var(--text-2xs)] font-semibold tracking-[0.06em] text-[var(--ink-muted)]"
            >
              {day}
            </div>
          ))}
        </div>
        {Array.from({ length: cells.length / 7 }, (_, weekIndex) => (
          <div key={`week-${weekIndex}`} role="row" className="contents">
            {cells.slice(weekIndex * 7, weekIndex * 7 + 7).map((cell) => {
              const status = calendarDayStatus(cell.date, today, runs);
              const run = findDailyHistoryRun(runs, cell.date);
              const disabled = !cell.inMonth || status === "before-start" || status === "future";
              const score = run?.totalScore ?? null;
              const dayNumber = Number(cell.date.slice(8));
              const visibleLabel = [
                String(dayNumber),
                score !== null ? String(score) : status === "unplayed" || status === "today-unplayed" ? "Play" : "",
              ]
                .filter(Boolean)
                .join(" ");
              if (disabled) {
                return (
                  <div key={cell.date} role="gridcell" className="min-w-0" aria-hidden={!cell.inMonth}>
                    <div className={`${cellClass(cell.inMonth ? status : "future", false)} w-full`}>
                      <span className="tnum text-[length:var(--text-xs)]">{cell.inMonth ? dayNumber : ""}</span>
                    </div>
                  </div>
                );
              }
              return (
                <div key={cell.date} role="gridcell" className="min-w-0">
                  <button
                    type="button"
                    data-testid={`archive-day-${cell.date}`}
                    aria-label={`${visibleLabel}, ${formatDisplayDate(cell.date)}, ${statusLabel(status, score)}`}
                    aria-pressed={selected === cell.date}
                    className={`${cellClass(status, selected === cell.date)} w-full`}
                    onClick={() => setSelected(cell.date)}
                  >
                    <span className="tnum text-[length:var(--text-xs)] font-semibold">{dayNumber}</span>
                    {score !== null ? (
                      <>
                        {" "}
                        <span
                          className={`tnum text-[length:var(--text-2xs)] leading-none ${
                            status === "caught-up" ? "text-[var(--accent-brass)]" : "text-[var(--accent-emerald)]"
                          }`}
                        >
                          {score}
                        </span>
                      </>
                    ) : status === "unplayed" || status === "today-unplayed" ? (
                      <>
                        {" "}
                        <span className="hidden text-[length:var(--text-2xs)] leading-none text-[var(--accent-brass)] min-[400px]:inline">
                          Play
                        </span>
                      </>
                    ) : null}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[length:var(--text-2xs)] text-[var(--ink-muted)]">
        <li>Emerald score: played live</li>
        <li>Brass score: caught up later</li>
        <li>Play: free unplayed day</li>
      </ul>

      <ArchiveDaySheet
        date={selected}
        today={today}
        run={selectedRun}
        status={selectedStatus}
        onClose={() => setSelected(null)}
      />
    </section>
  );
}

function ArchiveDaySheet({
  date,
  today,
  run,
  status,
  onClose,
}: {
  date: string | null;
  today: string;
  run: RunResult | undefined;
  status: CalendarDayStatus | null;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const { showToast } = useFieldToast();
  if (!date || !status) return null;
  const puzzleNumber = puzzleNumberForDate(date);
  const monthDay = formatArchiveDayLabel(date);
  const playHref = playHrefForDate(date, today, false);
  const practiceHref = playHrefForDate(date, today, true);
  const caughtUp = Boolean(run && isCaughtUpLater(run));

  const share = async () => {
    if (!run) return;
    const text = formatShareCard(run).text;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
    showToast({ message: "Results copied", tone: "copy" });
  };

  return (
    <AccessibleDialog
      open
      onClose={onClose}
      labelledBy="archive-day-title"
      className="topo-card relative z-10 flex max-h-[min(92dvh,calc(100dvh-1.5rem))] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] sm:rounded-[var(--radius-card)]"
    >
      <div className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="min-w-0">
          <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
            WALLACEA #{puzzleNumber}
          </p>
          <h2 id="archive-day-title" className="font-serif mt-1 text-2xl text-white">
            {formatDisplayDate(date)}
          </h2>
        </div>
        <ModalCloseButton onClick={onClose} testId="archive-day-close" />
      </div>
      <div
        className="min-h-0 flex-1 overflow-y-auto px-4 pb-5 sm:px-5"
        data-testid="archive-day-sheet"
        tabIndex={0}
        role="region"
        aria-label="Archive day details"
      >
        {run ? (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="tnum font-serif text-4xl text-[var(--accent-brass)]">{run.totalScore}</span>
              <span className="text-sm text-[var(--ink-muted)]">/ {run.maxScore}</span>
              <span
                className={`rounded-full px-2.5 py-1 text-[length:var(--text-xs)] font-semibold ${
                  caughtUp
                    ? "bg-[var(--accent-brass-tint)] text-[var(--accent-brass)]"
                    : "bg-[var(--accent-emerald-tint)] text-[var(--accent-emerald)]"
                }`}
              >
                {caughtUp ? "Caught up later" : "Played live"}
              </span>
            </div>
            <ol className="mt-4 space-y-2">
              {run.guesses.map((guess, index) => {
                const species = getSpecies(guess.speciesId);
                return (
                  <li
                    key={`${guess.speciesId}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-xl bg-black/20 px-3 py-2 text-sm"
                  >
                    <span className="min-w-0 truncate text-[var(--ink-secondary)]">
                      R{index + 1} · {species.commonName}
                    </span>
                    <span className="tnum text-[var(--ink-primary)]">{guess.percent}%</span>
                  </li>
                );
              })}
            </ol>
            <div className="mt-4 flex flex-wrap gap-2">
              <FieldActionButton
                idleLabel={copied ? "Copied ✓" : "Share card"}
                pendingLabel="Copying…"
                successLabel="Copied ✓"
                onAction={share}
              />
              <Link
                href={practiceHref}
                className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 py-2 text-sm"
              >
                Replay (practice)
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className="mt-3 text-sm text-[var(--ink-secondary)]">
              {date === today
                ? "Today's Daily 5 is ready. A live finish can extend your streak."
                : "This past day is free to play. Finishing it later is marked Caught up later and does not change your streak."}
            </p>
            <Link
              href={playHref}
              className="btn-primary mt-4 inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 py-2 text-sm"
            >
              {date === today ? "Play Today's 5 →" : `Play ${monthDay} →`}
            </Link>
          </>
        )}
      </div>
    </AccessibleDialog>
  );
}
