"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { AppShell } from "@/components/AppShell";
import {
  CompletionSeal,
  ConnectionsEmblem,
  CousinsEmblem,
  DailyGlobeEmblem,
  TransectEmblem,
} from "@/components/fieldSlate/FieldSlateEmblems";
import { puzzleNumberForDate, todayIso } from "@/domain/daily";
import { formatDisplayDate } from "@/lib/hub";
import { readFieldSlate, type FieldSlateCardState, type FieldSlateGameId } from "@/lib/fieldSlate";

const IDLE_SNAPSHOT = JSON.stringify(readFieldSlate("1970-01-01"));

const GAME_COPY: Record<
  FieldSlateGameId,
  { eyebrow: string; title: string; hook: string; time: string; Emblem: typeof DailyGlobeEmblem }
> = {
  daily: {
    eyebrow: "Where in the world?",
    title: "Daily 5 — Globe Expedition",
    hook: "5 species on the 3D globe",
    time: "~3 min",
    Emblem: DailyGlobeEmblem,
  },
  connections: {
    eyebrow: "How life connects",
    title: "BioConnections",
    hook: "4×4 ecological & evolutionary grid",
    time: "~3 min",
    Emblem: ConnectionsEmblem,
  },
  cousins: {
    eyebrow: "Shared ancestry vs. convergence",
    title: "Relatives or Lookalikes?",
    hook: "3D specimen face-off",
    time: "~2 min",
    Emblem: CousinsEmblem,
  },
  transect: {
    eyebrow: "Peak to abyss",
    title: "Vertical Transect",
    hook: "Altitude & ocean depth zones",
    time: "~3 min",
    Emblem: TransectEmblem,
  },
};

const EXPLORE_LINKS = [
  { href: "/birds", label: "Birds Mode", detail: "Song, specimen, and range" },
  { href: "/archive", label: "Daily Archive", detail: "Catch up on past Daily 5s" },
  { href: "/atlas", label: "Field Atlas", detail: "Ranges you have discovered" },
  { href: "/why", label: "Why Life Lives Here", detail: "The living puzzle of ranges and islands" },
  { href: "/scan", label: "Bio-Scanner", detail: "Identify a wildlife photo" },
  { href: "/groups", label: "Field Groups", detail: "Play with friends" },
] as const;

function subscribeFieldSlate(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("biotap-storage", listener);
  window.addEventListener("focus", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("biotap-storage", listener);
    window.removeEventListener("focus", listener);
  };
}

export function FieldSlateHub() {
  const today = todayIso();
  const snapshotJson = useSyncExternalStore(
    subscribeFieldSlate,
    () => JSON.stringify(readFieldSlate(today)),
    () => IDLE_SNAPSHOT,
  );
  const slate = JSON.parse(snapshotJson) as ReturnType<typeof readFieldSlate>;
  const puzzleNumber = puzzleNumberForDate(today);

  return (
    <AppShell>
      <div className="field-slate relative flex flex-col gap-[var(--space-section)]">
        <section className="topo-card overflow-hidden rounded-[28px] p-[var(--pad-card)]" data-testid="field-slate-header">
          <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.12em] text-[var(--accent-brass)]">
            TODAY&apos;S FIELD SLATE · DAILY #{puzzleNumber}
          </p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
            <h1 className="font-serif text-[length:var(--text-2xl)] leading-tight text-[var(--ink-primary)]">
              Today&apos;s Field Slate
            </h1>
            <p className="font-serif text-lg text-[var(--ink-secondary)]">{formatDisplayDate(today)}</p>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
            Four daily expeditions, each teaching a different reason life lives where it does.
          </p>

          <div className="mt-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-muted)]">DAILY EXPEDITION PROGRESS</p>
              <p className="tnum text-sm text-[var(--ink-secondary)]" data-testid="field-slate-progress-copy">
                {slate.completedCount} / 4 expeditions completed today
              </p>
            </div>
            <div
              className="flex items-center gap-2"
              role="progressbar"
              aria-label="Daily expedition progress"
              aria-valuemin={0}
              aria-valuemax={4}
              aria-valuenow={slate.completedCount}
              data-testid="field-slate-progress"
            >
              {slate.cards.map((card) => (
                <span
                  key={card.id}
                  data-testid={`field-slate-pip-${card.id}`}
                  data-complete={card.status === "done" ? "true" : "false"}
                  className={`field-slate-pip h-3.5 w-3.5 rounded-full border ${
                    card.status === "done"
                      ? "border-[var(--accent-emerald)] bg-[var(--accent-emerald)] shadow-[0_0_12px_rgba(76,214,138,0.55)]"
                      : card.status === "playing"
                        ? "border-[var(--accent-brass)] bg-[var(--accent-brass-tint)]"
                        : "border-[var(--border-control)] bg-[var(--track-bg)]"
                  }`}
                />
              ))}
              <span className="ml-1 h-1.5 min-w-0 flex-1 overflow-hidden rounded-full border border-[var(--track-border)] bg-[var(--track-bg)]">
                <span
                  className="block h-full bg-[var(--accent-emerald)]"
                  style={{ width: `${(slate.completedCount / 4) * 100}%` }}
                />
              </span>
            </div>
          </div>

          <div className="mt-5">
            <Link
              href={slate.continueHref}
              data-testid="field-slate-continue"
              className="btn-primary inline-flex min-h-11 max-w-full cursor-pointer items-center rounded-full px-5 py-2.5 text-sm shadow-[0_8px_24px_rgba(230,168,76,0.28)]"
            >
              <span className="truncate">{slate.continueLabel}</span>
            </Link>
          </div>
        </section>

        <section
          className="grid grid-cols-1 gap-3 md:grid-cols-2"
          aria-label="Today's daily games"
          data-testid="field-slate-grid"
        >
          {slate.cards.map((card) => (
            <FieldSlateCard key={card.id} card={card} />
          ))}
        </section>

        <section className="topo-card rounded-[24px] p-[var(--pad-card)]" data-testid="field-slate-explore">
          <h2 className="font-serif text-[length:var(--text-lg)] text-[var(--ink-primary)]">More field explorations</h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">Birds, archive days, atlas notes, and groups stay one tap away.</p>
          <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {EXPLORE_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="card-interactive flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 py-3"
                >
                  <span className="min-w-0">
                    <span className="block font-medium text-[var(--ink-primary)]">{link.label}</span>
                    <span className="block truncate text-xs text-[var(--ink-muted)]">{link.detail}</span>
                  </span>
                  <span aria-hidden="true" className="shrink-0 text-[var(--accent-brass)]">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}

function FieldSlateCard({ card }: { card: FieldSlateCardState }) {
  const copy = GAME_COPY[card.id];
  const Emblem = copy.Emblem;
  const done = card.status === "done";

  return (
    <article
      data-testid={`field-slate-card-${card.id}`}
      data-status={card.status}
      className={`topo-card relative flex min-h-[220px] flex-col rounded-[24px] p-4 ${done ? "border-[var(--accent-emerald)]/35" : ""}`}
    >
      <Link
        href={card.href}
        data-testid={`field-slate-cta-${card.id}`}
        className="card-interactive absolute inset-0 z-0 cursor-pointer rounded-[24px]"
        aria-label={`${card.cta} ${copy.title}`}
      />
      <div className="relative z-10 flex items-start justify-between gap-3 pointer-events-none">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${
              done
                ? "border-[var(--accent-emerald)]/40 bg-[var(--accent-emerald-tint)] text-[var(--accent-emerald)]"
                : "border-[var(--border-accent)] bg-[var(--accent-brass-tint)] text-[var(--accent-brass)]"
            }`}
          >
            {done ? <CompletionSeal className="h-7 w-7" /> : <Emblem className="h-8 w-8" />}
          </span>
          <div className="min-w-0">
            <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
              {copy.eyebrow}
            </p>
            <h2 className="font-serif mt-1 text-xl leading-tight text-[var(--ink-primary)]">{copy.title}</h2>
          </div>
        </div>
      </div>

      <p className="relative z-10 mt-3 text-sm leading-relaxed text-[var(--ink-secondary)] pointer-events-none">{copy.hook}</p>

      <div className="relative z-10 mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 pointer-events-none">
        <div className="min-w-0">
          {card.status === "idle" ? (
            <p className="text-xs text-[var(--ink-muted)]">{copy.time}</p>
          ) : null}
          {card.status === "playing" && card.progressLabel ? (
            <p
              data-testid={`field-slate-progress-${card.id}`}
              className="inline-flex min-h-8 items-center rounded-full border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-2.5 text-xs font-medium text-[var(--accent-brass)]"
            >
              {card.progressLabel}
            </p>
          ) : null}
          {card.status === "done" && card.resultLabel ? (
            <p
              data-testid={`field-slate-result-${card.id}`}
              className="inline-flex min-h-8 items-center rounded-full border border-[var(--accent-emerald)]/40 bg-[var(--accent-emerald-tint)] px-2.5 text-xs font-medium text-[var(--accent-emerald)]"
            >
              {card.resultLabel}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {card.status === "done" && card.replayHref ? (
            <Link
              href={card.replayHref}
              className="btn-ghost pointer-events-auto relative z-20 inline-flex min-h-11 cursor-pointer items-center rounded-full px-3.5 py-2 text-sm"
            >
              Replay
            </Link>
          ) : null}
          <span
            className={`${
              card.status === "done" ? "btn-ghost" : "btn-primary"
            } pointer-events-none inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm`}
          >
            {card.cta}
          </span>
        </div>
      </div>
    </article>
  );
}
