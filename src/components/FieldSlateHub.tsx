"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { AppShell } from "@/components/AppShell";
import { puzzleNumberForDate, todayIso } from "@/domain/daily";
import { formatDisplayDate } from "@/lib/hub";
import { readFieldSlate, type FieldSlateCardState, type FieldSlateGameId } from "@/lib/fieldSlate";

const IDLE_SNAPSHOT = JSON.stringify(readFieldSlate("1970-01-01"));

const GAME_COPY: Record<FieldSlateGameId, { eyebrow: string; title: string; hook: string; time: string }> = {
  daily: {
    eyebrow: "Where in the world?",
    title: "Daily 5 — Globe Expedition",
    hook: "5 species on the 3D globe",
    time: "~3 min",
  },
  connections: {
    eyebrow: "How life connects",
    title: "BioConnections",
    hook: "3×3 ecological & evolutionary grid",
    time: "~3 min",
  },
  cousins: {
    eyebrow: "Shared ancestry vs. convergence",
    title: "Relatives or Lookalikes?",
    hook: "3D specimen face-off",
    time: "~2 min",
  },
  transect: {
    eyebrow: "Peak to abyss",
    title: "Vertical Transect",
    hook: "Altitude & ocean depth zones",
    time: "~3 min",
  },
};

const EXPLORE_LINKS = [
  { href: "/birds", label: "Birds Mode", detail: "Song, specimen, and range", cta: "Open Birds Mode →" },
  { href: "/archive", label: "Daily Archive", detail: "Catch up on past Daily 5s", cta: "Open archive →" },
  { href: "/atlas", label: "Field Atlas", detail: "Ranges you have discovered", cta: "Open atlas →" },
  { href: "/why", label: "Why Life Lives Here", detail: "The living puzzle of ranges and islands", cta: "Why life lives here →" },
  { href: "/scan", label: "Bio-Scanner", detail: "Identify a wildlife photo", cta: "Open scanner →" },
  { href: "/groups", label: "Field Groups", detail: "Play with friends", cta: "Open groups →" },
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
      <div className="field-slate ds-stack relative">
        <section className="ds-card field-slate-header" data-testid="field-slate-header">
          <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-2">
            <p className="ds-kicker">TODAY&apos;S FIELD SLATE · DAILY #{puzzleNumber}</p>
            <p className="font-serif text-sm text-[var(--ink-secondary)]">{formatDisplayDate(today)}</p>
          </div>
          <h1 className="ds-title mt-1">Today&apos;s Field Slate</h1>

          <div className="mt-2 flex min-w-0 flex-wrap items-center justify-between gap-2">
            <p className="tnum text-sm text-[var(--ink-secondary)]" data-testid="field-slate-progress-copy">
              {slate.completedCount} / 4 expeditions completed today
            </p>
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
                  className={`field-slate-pip h-2.5 w-2.5 rounded-full border ${
                    card.status === "done"
                      ? "border-[var(--accent-emerald)] bg-[var(--accent-emerald)]"
                      : card.status === "playing"
                        ? "border-[var(--accent-brass)] bg-[var(--accent-brass-tint)]"
                        : "border-[var(--border-control)] bg-[var(--track-bg)]"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="mt-2">
            <Link href={slate.continueHref} data-testid="field-slate-continue" className="ds-btn-primary max-w-full">
              <span className="truncate">{slate.continueLabel}</span>
            </Link>
          </div>
        </section>

        <section className="ds-section" aria-label="Today's daily games" data-testid="field-slate-grid">
          <div className="flex flex-col gap-2">
            {slate.cards.map((card) => (
              <FieldSlateRow key={card.id} card={card} />
            ))}
          </div>
        </section>

        <section className="ds-section" data-testid="field-slate-explore" aria-labelledby="field-slate-explore-heading">
          <div className="ds-section-head">
            <h2 id="field-slate-explore-heading">More field explorations</h2>
          </div>
          <div className="flex flex-col gap-2">
            {EXPLORE_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className="ds-row" data-cta-route={link.href}>
                <span className="ds-row-copy">
                  <span className="ds-row-title">{link.label}</span>
                  <span className="ds-row-detail">{link.detail}</span>
                </span>
                <span className="ds-row-cta">{link.cta}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

function FieldSlateRow({ card }: { card: FieldSlateCardState }) {
  const copy = GAME_COPY[card.id];
  const detail = card.resultLabel ?? card.progressLabel ?? `${copy.hook} · ${copy.time}`;

  return (
    <article
      data-testid={`field-slate-card-${card.id}`}
      data-status={card.status}
      className="flex min-w-0 flex-col gap-1"
    >
      <Link href={card.href} data-testid={`field-slate-cta-${card.id}`} data-cta-route={card.href} className="ds-row">
        <span className="ds-row-copy">
          <span className="ds-kicker">{copy.eyebrow}</span>
          <span className="ds-row-title">{copy.title}</span>
          <span
            className="ds-row-detail"
            data-testid={
              card.status === "playing"
                ? `field-slate-progress-${card.id}`
                : card.status === "done"
                  ? `field-slate-result-${card.id}`
                  : undefined
            }
          >
            {detail}
          </span>
        </span>
        <span className="ds-row-cta">{card.cta}</span>
      </Link>
      {card.status === "done" && card.replayHref ? (
        <Link href={card.replayHref} className="ds-btn-quiet self-end">
          Replay
        </Link>
      ) : null}
    </article>
  );
}
