"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { NaturalistRankCrest } from "@/components/art/BioTapIcons";
import { careerRankCrestId } from "@/components/art/artIds";
import { FieldLogStrip } from "@/components/MasteryDashboard";
import { ProfilePathsSection } from "@/components/paths/ProfilePathsSection";
import { AppShell } from "@/components/AppShell";
import { buildNaturalistProfile, formatProfileShare } from "@/lib/progress/profile";
import { usePlayerStore } from "@/lib/player-store";
import { DISPLAY_NAME_MAX, saveDisplayName } from "@/lib/storage";

export function ProfileView() {
  const { runs, atlas, stats, displayName } = usePlayerStore();
  const profile = useMemo(() => buildNaturalistProfile(runs, atlas, stats), [runs, atlas, stats]);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(displayName);
  const [copied, setCopied] = useState(false);

  const commitName = () => {
    saveDisplayName(draft);
    setEditing(false);
  };

  const copySummary = async () => {
    const text = formatProfileShare({ displayName, profile });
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
  };

  const next = profile.career.next;
  const crestId = careerRankCrestId(profile.career.current.id);

  return (
    <AppShell>
      <div className="flex flex-col gap-5">
        <section className="topo-card rounded-[28px] p-[var(--pad-card)]">
          <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
            FIELD NATURALIST
          </p>
          <div className="mt-3 flex flex-wrap items-start gap-4">
            <NaturalistRankCrest rankId={crestId} size={72} title={profile.career.current.title} />
            <div className="min-w-0 flex-1">
              {editing ? (
                <form
                  className="flex flex-wrap items-center gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    commitName();
                  }}
                >
                  <label className="sr-only" htmlFor="naturalist-display-name">
                    Display name
                  </label>
                  <input
                    id="naturalist-display-name"
                    value={draft}
                    maxLength={DISPLAY_NAME_MAX}
                    onChange={(event) => setDraft(event.target.value)}
                    className="min-h-11 min-w-[12rem] flex-1 rounded-xl border border-[var(--border-control)] bg-black/20 px-3 text-[var(--ink-primary)]"
                  />
                  <button type="submit" className="btn-primary inline-flex min-h-11 items-center rounded-full px-4 text-sm">
                    Save
                  </button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-serif text-[length:var(--text-2xl)] text-[var(--ink-primary)]">{displayName}</h1>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(displayName);
                      setEditing(true);
                    }}
                    className="btn-ghost inline-flex min-h-11 items-center rounded-full px-3 text-sm"
                  >
                    Edit name
                  </button>
                </div>
              )}
              <p className="mt-2 font-serif text-xl text-[var(--accent-brass)]">{profile.career.current.title}</p>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                {next
                  ? `${profile.career.percent}% of the way to ${next.title}`
                  : "Career rank complete — keep reading the bare planet."}
              </p>
              <div
                className="mt-3 h-2 overflow-hidden rounded-full border border-[var(--track-border)] bg-[var(--track-bg)]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={profile.career.percent}
                aria-label={`Career rank progress: ${profile.career.percent}%`}
              >
                <span className="block h-full bg-[var(--accent-emerald)]" style={{ width: `${profile.career.percent}%` }} />
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            <HeroTile label="CURRENT STREAK" value={String(profile.currentStreak)} />
            <HeroTile label="LONGEST STREAK" value={String(profile.longestStreak)} />
            <HeroTile label="SPECIES FOUND" value={`${profile.speciesFound} / ${profile.speciesTotal}`} />
            <HeroTile label="EXPEDITIONS" value={String(profile.expeditions)} />
          </div>
        </section>

        <section className="topo-card rounded-[24px] p-4">
          <h2 className="font-serif text-[length:var(--text-lg)]">Accuracy & scoring</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-5">
            <HeroTile label="AVG DAILY 5" value={profile.averageDailyScore.display} compact />
            <HeroTile label="BEST DAILY" value={profile.bestDailyScore.display} compact />
            <HeroTile label="AVG PIN" value={profile.averagePinKm.display} compact />
            <HeroTile label="MEDIAN PIN" value={profile.medianPinKm.display} compact />
            <HeroTile label="BULLSEYES" value={profile.bullseyeCount.display} compact />
          </div>
          <p className="mt-2 text-xs text-[var(--ink-muted)]">Bullseyes land within 250 km or score 90%+.</p>
        </section>

        <section className="topo-card rounded-[24px] p-4">
          <h2 className="font-serif text-[length:var(--text-lg)]">Recent Daily scores</h2>
          {profile.dailyTrend.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--ink-secondary)]">No plays yet</p>
          ) : (
            <DailyScoreChart points={profile.dailyTrend} />
          )}
        </section>

        <section className="topo-card rounded-[24px] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="font-serif text-[length:var(--text-lg)]">Biogeographic realm mastery</h2>
            <div className="text-sm text-[var(--ink-secondary)]">
              {profile.strongestRealm ? (
                <p>
                  Strongest realm: <span className="text-[var(--accent-brass)]">{profile.strongestRealm.label}</span>
                </p>
              ) : (
                <p>Strongest realm: No plays yet</p>
              )}
              <p className="mt-1">
                Next frontier:{" "}
                <Link href={profile.nextFrontier.practiceHref} className="text-[var(--accent-emerald)]">
                  {profile.nextFrontier.label} →
                </Link>
              </p>
            </div>
          </div>
          <div className="mt-4 space-y-3">
            {profile.realms.map((row) => {
              const width = row.total === 0 ? 0 : Math.round((row.discovered / row.total) * 100);
              return (
                <div key={row.realm}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-[var(--ink-secondary)]">{row.label}</span>
                    <span className="tnum text-xs text-[var(--ink-muted)]">
                      {row.discovered}/{row.total}
                      {row.avgAccuracy === null ? " · No plays yet" : ` · avg ${row.avgAccuracy}%`}
                    </span>
                  </div>
                  <div
                    className="mt-1 h-2 overflow-hidden rounded-full border border-[var(--track-border)] bg-[var(--track-bg)]"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={row.total}
                    aria-valuenow={row.discovered}
                    aria-label={`${row.label} mastery: ${row.discovered} of ${row.total} species`}
                  >
                    <span className="block h-full bg-[var(--accent-emerald)]" style={{ width: `${width}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="topo-card rounded-[24px] p-4">
          <h2 className="font-serif text-[length:var(--text-lg)]">Taxonomic groups</h2>
          <div className="mt-4 space-y-3">
            {profile.taxa.map((row) => {
              const width = row.total === 0 ? 0 : Math.round((row.discovered / row.total) * 100);
              return (
                <div key={row.group}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-[var(--ink-secondary)]">{row.group}</span>
                    <span className="tnum text-xs text-[var(--ink-muted)]">
                      {row.discovered}/{row.total}
                      {row.avgAccuracy === null ? " · No plays yet" : ` · avg ${row.avgAccuracy}%`}
                    </span>
                  </div>
                  <div
                    className="mt-1 h-2 overflow-hidden rounded-full border border-[var(--track-border)] bg-[var(--track-bg)]"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={row.total}
                    aria-valuenow={row.discovered}
                    aria-label={`${row.group} mastery: ${row.discovered} of ${row.total} species`}
                  >
                    <span className="block h-full bg-[var(--accent-brass)]" style={{ width: `${width}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="grid gap-3 md:grid-cols-2">
          <article className="topo-card rounded-[24px] p-4">
            <h2 className="font-serif text-[length:var(--text-lg)]">Field highlights</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div>
                <dt className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">BEST PIN</dt>
                <dd className="mt-1 text-[var(--ink-primary)]">
                  {profile.bestPin ? `${profile.bestPin.commonName} · ${profile.bestPin.detail}` : "No plays yet"}
                </dd>
              </div>
              <div>
                <dt className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">
                  TOUGHEST SPECIES
                </dt>
                <dd className="mt-1 text-[var(--ink-primary)]">
                  {profile.toughestSpecies
                    ? `${profile.toughestSpecies.commonName} · ${profile.toughestSpecies.detail}`
                    : "No plays yet"}
                </dd>
              </div>
            </dl>
          </article>
          <article className="topo-card rounded-[24px] p-4">
            <h2 className="font-serif text-[length:var(--text-lg)]">Recent expeditions</h2>
            {profile.recentRuns.length === 0 ? (
              <div className="mt-3">
                <p className="text-sm text-[var(--ink-secondary)]">No plays yet</p>
                <Link href="/play" className="btn-primary mt-4 inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm">
                  Play Today&apos;s 5
                </Link>
              </div>
            ) : (
              <ul className="mt-3 space-y-2">
                {profile.recentRuns.map((run) => (
                  <li key={run.id} className="flex items-center justify-between rounded-xl bg-black/20 px-3 py-2 text-sm">
                    <span className="tnum">
                      {run.date} · {run.mode}
                    </span>
                    <span className="tnum text-[var(--accent-emerald)]">
                      {run.totalScore}/{run.maxScore}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </section>

        <FieldLogStrip runs={runs} />

        <ProfilePathsSection />

        <section className="topo-card rounded-[24px] p-4">
          <h2 className="font-serif text-[length:var(--text-lg)]">Shareable field card</h2>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            Copy a short summary of rank, streak, best daily, discoveries, and strongest realm.
          </p>
          <button
            type="button"
            onClick={() => void copySummary()}
            className="btn-primary mt-4 inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm"
          >
            {copied ? "Copied ✓" : "Copy Profile Summary"}
          </button>
        </section>
      </div>
    </AppShell>
  );
}

function HeroTile({ label, value, compact = false }: { label: string; value: string; compact?: boolean }) {
  const empty = value === "No plays yet" || value === "—";
  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-3">
      <p className={`tnum ${empty ? "text-base text-[var(--ink-muted)]" : compact ? "text-xl text-[var(--accent-brass)]" : "text-2xl text-[var(--accent-brass)]"}`}>
        {value}
      </p>
      <p className="mt-1 text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">{label}</p>
    </div>
  );
}

function DailyScoreChart({ points }: { points: Array<{ date: string; score: number }> }) {
  const width = 320;
  const height = 120;
  const max = Math.max(1000, ...points.map((point) => point.score));
  const gap = 6;
  const barWidth = Math.max(8, (width - gap * (points.length + 1)) / points.length);
  const label = points.map((point) => `${point.date}: ${point.score}`).join(", ");

  return (
    <figure className="mt-3">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Recent daily scores: ${label}`}
        className="h-32 w-full"
      >
        {points.map((point, index) => {
          const barHeight = Math.max(4, (point.score / max) * (height - 16));
          const x = gap + index * (barWidth + gap);
          const y = height - barHeight;
          return (
            <rect
              key={point.date}
              x={x}
              y={y}
              width={barWidth}
              height={barHeight}
              rx={3}
              fill={point.score >= 850 ? "#e5b35c" : "#4cd68a"}
            >
              <title>{`${point.date}: ${point.score}`}</title>
            </rect>
          );
        })}
      </svg>
      <figcaption className="sr-only">{label}</figcaption>
      <ol className="mt-2 flex flex-wrap gap-2 text-[length:var(--text-2xs)] text-[var(--ink-muted)]">
        {points.map((point) => (
          <li key={point.date} className="tnum">
            {point.date.slice(5)} · {point.score}
          </li>
        ))}
      </ol>
    </figure>
  );
}
