"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { NaturalistRankCrest } from "@/components/art/BioTapIcons";
import { careerRankCrestId } from "@/components/art/artIds";
import { ArchiveCalendar } from "@/components/ArchiveCalendar";
import { AccountDataPanel } from "@/components/AccountDataPanel";
import { FieldActionButton } from "@/components/field/FieldActionButton";
import { useFieldToast } from "@/components/field/fieldToast";
import { FieldDossierEditor } from "@/components/FieldDossierEditor";
import { FieldEmblem } from "@/components/FieldEmblem";
import { FieldLogStrip } from "@/components/MasteryDashboard";
import { ProfilePathsSection } from "@/components/paths/ProfilePathsSection";
import { AccountStrip } from "@/components/AccountStrip";
import { AppShell } from "@/components/AppShell";
import { MergePreview } from "@/components/MergePreview";
import { addDays, todayIso } from "@/domain/daily";
import { buildNaturalistProfile, formatProfileShare, type DailyScorePoint, type NaturalistProfile } from "@/lib/progress/profile";
import { pullRemoteProfile, saveProfileEverywhere } from "@/lib/profileClient";
import { usePlayerStore } from "@/lib/player-store";
import { copyTextToClipboard, sharePlainText } from "@/lib/shareText";
import { DISPLAY_NAME_MAX } from "@/lib/storage";
import {
  COUSINS_STORAGE_KEY,
  findCousinsDailyRun,
  readCousinsRuns,
  type CousinsRun,
} from "@/domain/cousinsOrTwins";
import { fetchModeRunHistory, type ModeRunHistoryRow } from "@/lib/convexModeRuns";
import { TRANSECT_RUN_MAX, TRANSECT_STORAGE_KEY, type TransectRun } from "@/domain/transect";
import { listTransectDailyRuns } from "@/lib/transectStorage";
import { CONNECTIONS_STORAGE_KEY, readConnectionsStore, type ConnectionsRun } from "@/lib/connectionsStorage";

const EYEBROW =
  "text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] uppercase text-[var(--ink-muted)]";

const EMPTY_COUSINS: CousinsRun[] = [];
let cachedCousinsRaw: string | null = null;
let cachedDailyCousins: CousinsRun[] = EMPTY_COUSINS;

function readDailyCousinsSnapshot(): CousinsRun[] {
  const raw = window.localStorage.getItem(COUSINS_STORAGE_KEY);
  if (raw === cachedCousinsRaw) return cachedDailyCousins;
  cachedCousinsRaw = raw;
  cachedDailyCousins = readCousinsRuns(window.localStorage).filter((run) => run.mode === "daily");
  return cachedDailyCousins;
}

function subscribeCousinsSnapshot(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("biotap-storage", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("biotap-storage", listener);
  };
}

const EMPTY_TRANSECT: TransectRun[] = [];
let cachedTransectRaw: string | null = null;
let cachedDailyTransect: TransectRun[] = EMPTY_TRANSECT;

function readDailyTransectSnapshot(): TransectRun[] {
  const raw = window.localStorage.getItem(TRANSECT_STORAGE_KEY);
  if (raw === cachedTransectRaw) return cachedDailyTransect;
  cachedTransectRaw = raw;
  cachedDailyTransect = listTransectDailyRuns();
  return cachedDailyTransect;
}

const EMPTY_CONNECTIONS: ConnectionsRun[] = [];
let cachedConnectionsRaw: string | null = null;
let cachedDailyConnections: ConnectionsRun[] = EMPTY_CONNECTIONS;

function readDailyConnectionsSnapshot(): ConnectionsRun[] {
  const raw = window.localStorage.getItem(CONNECTIONS_STORAGE_KEY);
  if (raw === cachedConnectionsRaw) return cachedDailyConnections;
  cachedConnectionsRaw = raw;
  cachedDailyConnections = Object.values(readConnectionsStore().runs).filter(
    (run) => run.status === "won" || run.status === "lost",
  );
  return cachedDailyConnections;
}

function formatCount(value: number): string {
  return value.toLocaleString("en-US");
}

function formatKm(value: number | null, empty: string): string {
  if (value === null || !Number.isFinite(value)) return empty;
  return `${formatCount(value)} km`;
}

function formatScore(value: number | null, empty: string): string {
  if (value === null || !Number.isFinite(value)) return empty;
  return formatCount(value);
}

function formatHighlightDetail(detail: string): string {
  const km = /^(\d+(?:\.\d+)?) km$/.exec(detail);
  if (!km) return detail;
  return `${Number(km[1]).toLocaleString("en-US")} km`;
}

function speciesPercent(found: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((found / total) * 1000) / 10;
}

export function ProfileView() {
  const { runs, atlas, stats, displayName, dossier } = usePlayerStore();
  const profile = useMemo(() => buildNaturalistProfile(runs, atlas, stats), [runs, atlas, stats]);
  const [editing, setEditing] = useState(false);
  const [dossierOpen, setDossierOpen] = useState(false);
  const [draft, setDraft] = useState(displayName);
  const { showToast } = useFieldToast();
  const cousinsRuns = useSyncExternalStore(subscribeCousinsSnapshot, readDailyCousinsSnapshot, () => EMPTY_COUSINS);
  const transectRuns = useSyncExternalStore(subscribeCousinsSnapshot, readDailyTransectSnapshot, () => EMPTY_TRANSECT);
  const connectionsRuns = useSyncExternalStore(subscribeCousinsSnapshot, readDailyConnectionsSnapshot, () => EMPTY_CONNECTIONS);
  const [syncedModeRuns, setSyncedModeRuns] = useState<ModeRunHistoryRow[]>([]);

  useEffect(() => {
    let cancelled = false;
    void fetchModeRunHistory().then((rows) => {
      if (!cancelled) setSyncedModeRuns(rows);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    void pullRemoteProfile();
  }, []);

  const commitName = () => {
    void saveProfileEverywhere({ displayName: draft })
      .then(() => showToast({ message: "Name saved", tone: "success" }))
      .catch((caught: unknown) => {
        showToast({
          message: caught instanceof Error ? caught.message : "Could not save that name.",
          tone: "error",
        });
      });
    setEditing(false);
  };

  const cancelEdit = () => {
    setDraft(displayName);
    setEditing(false);
  };

  const profileShareText = () =>
    formatProfileShare({
      displayName,
      profile,
      origin: typeof window === "undefined" ? undefined : window.location.origin,
    });

  const copySummary = async () => {
    await copyTextToClipboard(profileShareText());
    showToast({ message: "Summary copied", tone: "copy" });
  };

  const shareSummary = async () => {
    const outcome = await sharePlainText(profileShareText());
    if (outcome === "copied") showToast({ message: "Summary copied", tone: "copy" });
    if (outcome === "shared") showToast({ message: "Summary shared", tone: "success" });
  };

  const next = profile.career.next;
  const crestId = careerRankCrestId(profile.career.current.id);
  const foundPct = speciesPercent(profile.speciesFound, profile.speciesTotal);

  return (
    <AppShell>
      <div className="flex min-w-0 flex-col gap-5">
        <AccountStrip />
        <MergePreview />
        <section className="topo-card relative overflow-hidden rounded-[28px] p-[var(--pad-card)]">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <div className="relative shrink-0 p-1.5">
              <span
                aria-hidden
                className="pointer-events-none absolute -inset-2.5 rounded-full"
                style={{
                  background:
                    "radial-gradient(circle, rgba(229,179,92,0.28) 0%, rgba(229,179,92,0.08) 45%, transparent 70%)",
                }}
              />
              <div className="relative flex flex-col items-center gap-1">
                <FieldEmblem
                  emblem={dossier.avatarEmblem}
                  color={dossier.avatarColor}
                  size={64}
                  title={`${displayName} field emblem`}
                />
                <NaturalistRankCrest rankId={crestId} size={28} title={profile.career.current.title} />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              {editing ? (
                <form
                  className="flex min-w-0 flex-wrap items-center gap-2"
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
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        event.preventDefault();
                        cancelEdit();
                      }
                    }}
                    className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--border-control)] bg-black/20 px-3 text-[var(--ink-primary)]"
                  />
                  <button type="submit" className="btn-primary inline-flex min-h-11 items-center rounded-full px-4 text-sm">
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="btn-ghost inline-flex min-h-11 items-center rounded-full px-4 text-sm"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <div className="flex min-w-0 items-center gap-1" data-testid="profile-identity-row">
                  <h1 className="min-w-0 break-words font-serif text-[1.75rem] leading-[1.1] text-[var(--ink-primary)] sm:text-[length:var(--text-2xl)]">
                    {displayName}
                  </h1>
                  <button
                    type="button"
                    aria-label="Edit name"
                    data-testid="profile-edit-name"
                    onClick={() => {
                      setDraft(displayName);
                      setEditing(true);
                    }}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                  >
                    <span className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-full border border-[var(--border-control)]">
                      <PencilIcon />
                    </span>
                  </button>
                </div>
              )}
              <p className="mt-1.5 inline-block max-w-full rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-2.5 py-1 text-[length:var(--text-2xs)] leading-snug font-semibold tracking-[0.08em] text-[var(--accent-brass)] uppercase">
                FIELD NATURALIST · {profile.career.current.title}
              </p>
              {dossier.bio ? <p className="mt-2 text-sm text-[var(--ink-secondary)]">{dossier.bio}</p> : null}
              <p className="mt-2 text-xs text-[var(--ink-muted)]">
                {[dossier.homeRealm || null, dossier.favoriteTaxon || null].filter(Boolean).join(" · ") ||
                  "Add a home realm and favorite taxon in your Field Dossier."}
              </p>
              <button
                type="button"
                data-testid="edit-field-dossier"
                className="btn-ghost mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
                onClick={() => setDossierOpen(true)}
              >
                Edit Field Dossier
              </button>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-baseline justify-between gap-2 text-xs text-[var(--ink-secondary)]">
              {next ? (
                <p>
                  <span className="tnum font-semibold text-[var(--accent-emerald)]">{profile.career.percent}%</span> to{" "}
                  {next.title}
                </p>
              ) : (
                <p>Career rank complete — keep reading the bare planet.</p>
              )}
              <p className="tnum shrink-0 text-[var(--ink-muted)]">{next ? "Next rank" : "Complete"}</p>
            </div>
            <div
              className="relative mt-2 h-2.5 rounded-full border border-[var(--track-border)] bg-[var(--track-bg)]"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={profile.career.percent}
              aria-label={`Career rank progress: ${profile.career.percent}%`}
            >
              <span
                className="absolute inset-y-0 left-0 rounded-full"
                style={{
                  width: `${profile.career.percent}%`,
                  background: "linear-gradient(90deg, #2FA968, var(--accent-emerald))",
                }}
              />
              {[25, 50, 75].map((tick) => (
                <span
                  key={tick}
                  aria-hidden
                  className="absolute -top-[3px] -bottom-[3px] w-0.5 -translate-x-1/2 rounded-sm"
                  style={{
                    left: `${tick}%`,
                    background: tick <= profile.career.percent ? "rgba(6,21,13,0.55)" : "var(--track-border)",
                  }}
                />
              ))}
              <span
                aria-hidden
                className="absolute top-1/2 right-[-2px] h-3.5 w-3.5 -translate-y-1/2 rounded-full border-2 border-[var(--accent-brass)] bg-[var(--surface-card)]"
              />
            </div>
            <div className="mt-1.5 flex justify-between gap-2 text-[length:var(--text-2xs)] text-[var(--ink-muted)]">
              <span className="truncate">{profile.career.current.title}</span>
              {next ? <span className="truncate text-[var(--accent-brass)]">{next.title} ◆</span> : null}
            </div>
          </div>
        </section>

        <section
          className="grid min-w-0 grid-cols-3 overflow-hidden rounded-[20px] border border-[var(--border-default)] bg-[var(--surface-elevated)]"
          aria-label="Career totals"
        >
          <KpiCell
            value={
              <>
                {formatCount(profile.currentStreak)}
                <span className="ml-1 font-sans text-xs font-normal text-[var(--ink-muted)]">
                  · best {formatCount(profile.longestStreak)}
                </span>
              </>
            }
            label="Streak"
            icon={<FlameIcon />}
          />
          <KpiCell
            className="border-x border-[var(--border-subtle)]"
            value={
              <span className="flex min-w-0 items-center gap-1.5" data-testid="profile-species-kpi">
                <span className="tnum whitespace-nowrap">
                  {profile.speciesFound}/{profile.speciesTotal}
                </span>
                <SpeciesRing pct={foundPct} />
              </span>
            }
            label={
              <>
                Species
                <span className="tnum tracking-normal text-[var(--accent-emerald)]">· {foundPct}%</span>
              </>
            }
            icon={<LeafIcon />}
          />
          <KpiCell value={formatCount(profile.expeditions)} label="Expeditions" icon={<CompassIcon />} />
        </section>

        <section className="topo-card rounded-[24px] p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-[length:var(--text-lg)]">Recent Daily scores</h2>
            {profile.hasPlays ? (
              <p className="tnum text-xs text-[var(--ink-secondary)]">
                Best <span className="font-semibold text-[var(--accent-brass)]">{formatScore(profile.bestDailyScore.value, "—")}</span>
                <span className="mx-1.5 text-[var(--ink-muted)]">·</span>
                Avg{" "}
                <span className="font-semibold text-[var(--accent-emerald)]">
                  {formatScore(profile.averageDailyScore.value, "—")}
                </span>
              </p>
            ) : null}
          </div>
          {profile.dailyTrend.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--ink-secondary)]">No plays yet</p>
          ) : (
            <DailyScoreChart points={profile.dailyTrend} />
          )}
        </section>

        <ArchiveCalendar />

        <section className="topo-card rounded-[24px] p-4">
          <h2 className="font-serif text-[length:var(--text-lg)]">Accuracy & scoring</h2>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <HeadlineScore
              label="Avg Daily 5"
              value={profile.averageDailyScore.value}
              empty={profile.averageDailyScore.display}
              icon={<ChartIcon />}
            />
            <HeadlineScore
              label="Best Daily"
              value={profile.bestDailyScore.value}
              empty={profile.bestDailyScore.display}
              icon={<TrophyIcon />}
            />
          </div>
          <div
            className="mt-2.5 grid grid-cols-3 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-black/20"
            data-testid="accuracy-pin-strip"
          >
            <PinCell label="Avg pin" value={formatKm(profile.averagePinKm.value, profile.averagePinKm.display)} />
            <PinCell
              label="Median pin"
              value={formatKm(profile.medianPinKm.value, profile.medianPinKm.display)}
              divided
            />
            <PinCell
              label="Bullseyes"
              value={
                profile.bullseyeCount.value === null
                  ? profile.bullseyeCount.display
                  : formatCount(profile.bullseyeCount.value)
              }
            />
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[length:var(--text-2xs)] text-[var(--ink-muted)]">
            <TargetIcon />
            Bullseyes land within 250 km or score 90%+.
          </p>
          <p className="mt-1 text-[length:var(--text-2xs)] text-[var(--ink-muted)]">
            Avg Daily 5 includes live days and catch-up archive plays.
          </p>
        </section>

        <section className="topo-card rounded-[24px] p-4">
          <h2 className="font-serif text-[length:var(--text-lg)]">Biogeographic realm mastery</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="min-w-0 rounded-[14px] border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-3 py-2.5">
              <p className={EYEBROW}>Strongest</p>
              <p className="mt-0.5 truncate font-serif text-[17px] text-[var(--accent-brass)]">
                {profile.strongestRealm?.label ?? "No plays yet"}
              </p>
            </div>
            <Link
              href={profile.nextFrontier.practiceHref}
              className="min-h-11 min-w-0 rounded-[14px] border border-[rgba(76,214,138,0.5)] bg-[var(--accent-emerald-tint)] px-3 py-2.5"
            >
              <p className={`${EYEBROW} text-[var(--accent-emerald)]`}>Next frontier</p>
              <p className="mt-0.5 truncate font-serif text-[17px] text-[var(--accent-emerald)]">
                {profile.nextFrontier.label} →
              </p>
            </Link>
          </div>
          <div className="mt-2.5 flex flex-col gap-0.5">
            {profile.realms.map((row) => (
              <MasteryRow
                key={row.realm}
                label={row.label}
                found={row.discovered}
                total={row.total}
                avg={row.avgAccuracy}
                color="var(--accent-emerald)"
                strongest={profile.strongestRealm?.realm === row.realm}
                href={row.practiceHref}
              />
            ))}
          </div>
        </section>

        <section className="topo-card rounded-[24px] p-4">
          <h2 className="font-serif text-[length:var(--text-lg)]">Taxonomic groups</h2>
          <div className="mt-2.5 flex flex-col gap-0.5">
            {profile.taxa.map((row) => (
              <MasteryRow
                key={row.group}
                label={row.group}
                found={row.discovered}
                total={row.total}
                avg={row.avgAccuracy}
                color="var(--accent-brass)"
              />
            ))}
          </div>
        </section>

        <section className="grid gap-3 md:grid-cols-2">
          <article className="topo-card rounded-[24px] p-4">
            <h2 className="font-serif text-[length:var(--text-lg)]">Field highlights</h2>
            <div className="mt-3 flex flex-col gap-2">
              <SpecimenTag
                kicker="Best pin"
                value={
                  profile.bestPin
                    ? `${profile.bestPin.commonName} · ${formatHighlightDetail(profile.bestPin.detail)}`
                    : "No plays yet"
                }
                icon={<PinIcon />}
                accent="var(--accent-emerald)"
              />
              <SpecimenTag
                kicker="Toughest species"
                value={
                  profile.toughestSpecies
                    ? `${profile.toughestSpecies.commonName} · ${profile.toughestSpecies.detail}`
                    : "No plays yet"
                }
                icon={<SparkIcon />}
                accent="var(--accent-brass)"
              />
            </div>
          </article>
          <article className="topo-card rounded-[24px] p-4">
            <h2 className="font-serif text-[length:var(--text-lg)]">Recent expeditions</h2>
            {profile.recentRuns.length === 0 ? (
              <div className="mt-3">
                <p className="text-sm text-[var(--ink-secondary)]">No plays yet</p>
                <Link href="/play/daily" className="btn-primary mt-4 inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm">
                  Play Today&apos;s 5
                </Link>
              </div>
            ) : (
              <ul className="mt-3 flex flex-col gap-1.5">
                {profile.recentRuns.map((run) => (
                  <li
                    key={run.id}
                    className="flex min-h-11 items-center justify-between gap-2 rounded-xl bg-black/20 px-3 py-1.5 text-sm"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2 text-[var(--ink-secondary)]">
                      <CompassIcon />
                      <span className="tnum truncate">
                        {run.date} · {run.mode}
                      </span>
                    </span>
                    <span className="tnum shrink-0 font-semibold text-[var(--accent-emerald)]">
                      {formatCount(run.totalScore)}/{formatCount(run.maxScore)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </section>

        <FieldLogStrip runs={runs} />

        <section className="topo-card rounded-[24px] p-4" data-testid="profile-field-modes">
          <h2 className="font-serif text-[length:var(--text-lg)]">Field modes</h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            BioConnections, Relatives or Lookalikes, and Vertical Transect stay on this device first, then sync when the live field log is reachable.
          </p>
          {cousinsRuns.length === 0 && transectRuns.length === 0 && connectionsRuns.length === 0 && syncedModeRuns.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--ink-secondary)]">No field-mode finishes yet</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-1.5">
              {(syncedModeRuns.length > 0
                ? syncedModeRuns
                : [
                    ...connectionsRuns.map((run) => ({
                      mode: "connections" as const,
                      dateKey: run.date,
                      score: run.status === "won" ? 4 : run.solvedGroupIds.length,
                      maxScore: 4,
                      perfectCount: run.status === "won" && run.mistakes === 0 ? 1 : 0,
                      mistakes: run.mistakes,
                      completedAt: run.completedAt ?? `${run.date}T00:00:00.000Z`,
                    })),
                    ...cousinsRuns.map((run) => ({
                      mode: "cousins" as const,
                      dateKey: run.date,
                      score: run.score,
                      maxScore: run.guesses.length,
                      perfectCount: run.score === run.guesses.length ? 1 : 0,
                      mistakes: run.guesses.length - run.score,
                      completedAt: run.completedAt,
                    })),
                    ...transectRuns.map((run) => ({
                      mode: "transect" as const,
                      dateKey: run.date,
                      score: run.totalScore,
                      maxScore: TRANSECT_RUN_MAX,
                      perfectCount: run.guesses.filter((guess) => guess.score === 100).length,
                      mistakes: run.guesses.filter((guess) => guess.score < 100).length,
                      completedAt: run.completedAt,
                    })),
                  ].sort((a, b) => b.dateKey.localeCompare(a.dateKey) || a.mode.localeCompare(b.mode))
              )
                .slice(0, 6)
                .map((run) => (
                  <li
                    key={`${run.mode}-${run.dateKey}`}
                    className="flex min-h-11 items-center justify-between gap-2 rounded-xl bg-black/20 px-3 py-1.5 text-sm"
                  >
                    <span className="tnum truncate text-[var(--ink-secondary)]">
                      {run.dateKey} · {run.mode === "transect" ? "Vertical Transect" : run.mode === "connections" ? "BioConnections" : "Relatives or Lookalikes"}
                      {syncedModeRuns.length > 0 ? " · synced" : ""}
                    </span>
                    <span className="tnum shrink-0 font-semibold text-[var(--accent-emerald)]">
                      {run.score}/{run.maxScore}
                    </span>
                  </li>
                ))}
            </ul>
          )}
          {findCousinsDailyRun(cousinsRuns, todayIso()) ? (
            <p className="mt-2 text-[length:var(--text-2xs)] text-[var(--ink-muted)]">Today&apos;s face-off is saved.</p>
          ) : null}
        </section>

        <ProfilePathsSection />

        <AccountDataPanel />

        <section className="topo-card rounded-[24px] p-4">
          <h2 className="font-serif text-[length:var(--text-lg)]">Shareable field card</h2>
          <SharePreview displayName={displayName} profile={profile} crestId={crestId} />
          <div className="mt-3 flex flex-wrap gap-2">
            <FieldActionButton
              idleLabel={
                <>
                  <ShareIcon />
                  Share
                </>
              }
              pendingLabel="Sharing…"
              successLabel="Shared"
              onAction={shareSummary}
            />
            <FieldActionButton
              variant="ghost"
              idleLabel={
                <>
                  <CopyIcon />
                  Copy Summary
                </>
              }
              pendingLabel="Copying…"
              successLabel="Copied!"
              aria-label="Copy Summary"
              onAction={copySummary}
            />
          </div>
        </section>
      </div>
      <FieldDossierEditor
        key={dossierOpen ? "open" : "closed"}
        open={dossierOpen}
        dossier={dossier}
        onClose={() => setDossierOpen(false)}
      />
    </AppShell>
  );
}

function KpiCell({
  value,
  label,
  icon,
  className = "",
}: {
  value: ReactNode;
  label: ReactNode;
  icon: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-1 px-2 py-2.5 sm:px-3 sm:py-3 ${className}`}>
      <p className="tnum min-w-0 font-serif text-[1.35rem] leading-none text-[var(--accent-brass)] sm:text-2xl">{value}</p>
      <p className={`${EYEBROW} flex min-w-0 flex-col items-start gap-0.5 tracking-[0.04em] sm:flex-row sm:items-center sm:gap-1`}>
        <span className="shrink-0">{icon}</span>
        <span className="min-w-0 leading-snug">{label}</span>
      </p>
    </div>
  );
}

function SpeciesRing({ pct }: { pct: number }) {
  const radius = 12;
  const circ = 2 * Math.PI * radius;
  return (
    <svg
      width={22}
      height={22}
      viewBox="0 0 30 30"
      role="img"
      aria-label={`${pct}% of species found`}
      data-testid="profile-species-ring"
      className="shrink-0"
    >
      <circle cx="15" cy="15" r={radius} stroke="var(--track-bg)" strokeWidth="3.5" fill="none" />
      <circle
        cx="15"
        cy="15"
        r={radius}
        stroke="var(--accent-emerald)"
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={circ * (1 - Math.min(100, Math.max(0, pct)) / 100)}
        transform="rotate(-90 15 15)"
      />
    </svg>
  );
}

function HeadlineScore({
  label,
  value,
  empty,
  icon,
}: {
  label: string;
  value: number | null;
  empty: string;
  icon: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-3 sm:px-3.5">
      <p className={`${EYEBROW} flex items-center gap-1.5`}>
        {icon}
        {label}
      </p>
      {value === null ? (
        <p className="mt-1.5 text-base text-[var(--ink-muted)]">{empty}</p>
      ) : (
        <p className="tnum mt-1.5 font-serif text-[1.85rem] leading-none text-[var(--accent-brass)] sm:text-[2.1rem]">
          {formatCount(value)}
          <span className="ml-1 font-sans text-[13px] text-[var(--ink-muted)]">/ {formatCount(1000)}</span>
        </p>
      )}
    </div>
  );
}

function PinCell({ label, value, divided = false }: { label: string; value: string; divided?: boolean }) {
  const empty = value === "No plays yet" || value === "—";
  return (
    <div
      className={`min-w-0 px-1.5 py-2.5 text-center sm:px-2.5 ${divided ? "border-x border-[var(--border-subtle)]" : ""}`}
    >
      <p
        className={`tnum text-center font-semibold ${
          empty ? "text-xs leading-snug text-[var(--ink-muted)]" : "text-[15px] sm:text-[17px] text-[var(--ink-primary)]"
        }`}
      >
        {value}
      </p>
      <p className={`${EYEBROW} mt-1 whitespace-nowrap`}>{label}</p>
    </div>
  );
}

function DotTrack({ found, total, color }: { found: number; total: number; color: string }) {
  const dots = Math.min(Math.max(total, 1), 12);
  const filled = Math.round((found / Math.max(1, total)) * dots);
  return (
    <span aria-hidden className="inline-flex items-center gap-[3px]">
      {Array.from({ length: dots }, (_, index) => (
        <span
          key={index}
          className="h-1.5 w-1.5 rounded-full border"
          style={{
            background: index < filled ? color : "var(--track-bg)",
            borderColor: index < filled ? color : "var(--track-border)",
          }}
        />
      ))}
    </span>
  );
}

function MasteryRow({
  label,
  found,
  total,
  avg,
  color,
  strongest = false,
  href,
}: {
  label: string;
  found: number;
  total: number;
  avg: number | null;
  color: string;
  strongest?: boolean;
  href?: string;
}) {
  const body = (
    <>
      <div className="min-w-0">
        <p className="truncate text-sm text-[var(--ink-primary)]">{label}</p>
        {" "}
        <div className="mt-1.5 flex min-w-0 items-center gap-2">
          <DotTrack found={found} total={total} color={color} />
          <span className="tnum text-[length:var(--text-2xs)] text-[var(--ink-muted)]">
            {found}/{total}
          </span>
        </div>
      </div>
      {" "}
      <span
        className={`tnum shrink-0 rounded-full border px-2 py-0.5 text-[length:var(--text-2xs)] font-semibold whitespace-nowrap ${
          avg === null
            ? "border-[var(--border-subtle)] text-[var(--ink-muted)]"
            : "border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--ink-secondary)]"
        }`}
      >
        {avg === null ? "Unplayed" : `${avg}% avg`}
      </span>
      {href ? <ChevronIcon /> : <span className="w-4" aria-hidden />}
    </>
  );

  const className = `grid min-h-11 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 rounded-xl px-2 py-1.5 ${
    strongest ? "bg-[var(--accent-brass-tint)]" : ""
  }`;

  if (href) {
    return (
      <Link
        href={href}
        className={className}
        aria-label={`${label} ${found}/${total} ${avg === null ? "Unplayed" : `${avg}% avg`}`}
      >
        {body}
      </Link>
    );
  }

  return (
    <div
      className={className}
      role="group"
      aria-label={`${label} ${found}/${total} ${avg === null ? "Unplayed" : `${avg}% avg`}`}
    >
      {body}
    </div>
  );
}

function SpecimenTag({
  kicker,
  value,
  icon,
  accent,
}: {
  kicker: string;
  value: string;
  icon: ReactNode;
  accent: string;
}) {
  return (
    <div
      className="relative flex items-center gap-2.5 rounded-r-[14px] rounded-l border border-[var(--border-subtle)] bg-[var(--surface-elevated)] py-2.5 pr-3 pl-3.5"
      style={{ borderLeft: `3px solid ${accent}` }}
    >
      <span
        aria-hidden
        className="absolute top-1/2 left-[5px] h-[5px] w-[5px] -translate-y-1/2 rounded-full border bg-[var(--surface-card)]"
        style={{ borderColor: accent }}
      />
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-black/25">{icon}</span>
      <div className="min-w-0">
        <p className={EYEBROW}>{kicker}</p>
        <p className="mt-0.5 text-sm text-[var(--ink-primary)]">{value}</p>
      </div>
    </div>
  );
}

function SharePreview({
  displayName,
  profile,
  crestId,
}: {
  displayName: string;
  profile: NaturalistProfile;
  crestId: ReturnType<typeof careerRankCrestId>;
}) {
  const tiles = [
    ["Streak", formatCount(profile.currentStreak)],
    ["Best", formatScore(profile.bestDailyScore.value, "—")],
    ["Species", `${profile.speciesFound}/${profile.speciesTotal}`],
    ["Realm", profile.strongestRealm?.label ?? "None yet"],
  ] as const;

  return (
    <div className="relative mt-3 overflow-hidden rounded-[18px] border border-[var(--border-accent)] bg-[linear-gradient(160deg,#13221B_0%,#0C1611_60%,#0a1410_100%)] p-3.5">
      <span
        aria-hidden
        className="pointer-events-none absolute -top-8 -right-8 h-[140px] w-[140px] rounded-full"
        style={{ background: "radial-gradient(circle, rgba(229,179,92,0.18), transparent 70%)" }}
      />
      <div className="relative flex items-center gap-3">
        <NaturalistRankCrest rankId={crestId} size={48} title={`${profile.career.current.title} crest`} />
        <div className="min-w-0">
          <p className={`${EYEBROW} text-[var(--accent-brass)]`}>BioTap · Field Naturalist</p>
          <p className="mt-0.5 truncate font-serif text-[22px] text-[var(--ink-primary)]">{displayName}</p>
          <p className="text-[13px] text-[var(--accent-brass)]">{profile.career.current.title}</p>
        </div>
      </div>
      <div className="relative mt-3 grid grid-cols-4 gap-1.5">
        {tiles.map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-[10px] bg-black/25 px-0.5 py-1.5 text-center">
            <p
              className={`tnum truncate font-semibold leading-5 text-[var(--ink-primary)] ${
                label === "Realm" ? "text-[11px]" : "text-[15px]"
              }`}
            >
              {value}
            </p>
            <p className={`${EYEBROW} mt-0.5`}>{label}</p>
          </div>
        ))}
      </div>
      <p className="relative mt-2.5 text-[length:var(--text-2xs)] text-[var(--ink-muted)]">
        Spoiler-free: no species names or locations.
      </p>
    </div>
  );
}

function useChartWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(328);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const update = () => setWidth(Math.max(240, Math.round(node.clientWidth) || 328));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return { ref, width };
}

function lastSevenDays(today: string): string[] {
  return Array.from({ length: 7 }, (_, index) => addDays(today, index - 6));
}

function DailyScoreChart({ points }: { points: DailyScorePoint[] }) {
  const { ref, width } = useChartWidth();
  const weekMode = points.length <= 7;
  const today = todayIso();
  const columns = weekMode
    ? lastSevenDays(today).map((date) => ({
        date,
        score: points.find((point) => point.date === date)?.score ?? null,
      }))
    : points.map((point) => ({ date: point.date, score: point.score as number | null }));

  const height = 168;
  const left = 36;
  const right = 8;
  const top = 16;
  const base = 132;
  const plotW = Math.max(1, width - left - right);
  const slot = plotW / Math.max(1, columns.length);
  const barW = Math.min(28, Math.max(8, slot * 0.62));
  const yFor = (score: number) => base - (Math.min(1000, Math.max(0, score)) / 1000) * (base - top);
  const centers = columns.map((_, index) => left + slot * index + slot / 2);
  const linePoints = columns
    .map((column, index) => (column.score === null ? null : `${centers[index]},${yFor(column.score)}`))
    .filter((value): value is string => value !== null);
  const summary = columns
    .map((column) => (column.score === null ? `${column.date}: not played` : `${column.date}: ${column.score}`))
    .join(", ");

  return (
    <figure className="mt-3 min-w-0" ref={ref}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        role="img"
        aria-label={`Recent daily scores: ${summary}`}
        className="block w-full"
      >
        {[0, 500, 1000].map((guide) => (
          <g key={guide}>
            <line
              x1={left}
              x2={width - right}
              y1={yFor(guide)}
              y2={yFor(guide)}
              stroke={guide === 0 ? "var(--track-border)" : "var(--border-default)"}
              strokeDasharray={guide === 0 ? undefined : "3 4"}
            />
            <text
              x={left - 6}
              y={yFor(guide) + 3.5}
              textAnchor="end"
              fontSize={11}
              fill="var(--ink-muted)"
              className="tnum"
            >
              {guide === 1000 ? "1,000" : String(guide)}
            </text>
          </g>
        ))}
        {columns.map((column, index) => {
          const cx = centers[index] ?? left;
          const x = cx - barW / 2;
          const label =
            columns.length <= 7
              ? column.date.slice(8)
              : index % 3 === 0 || index === columns.length - 1
                ? column.date.slice(5)
                : "";
          if (column.score === null) {
            return (
              <g key={column.date}>
                <rect
                  data-testid="daily-score-empty"
                  x={x}
                  y={top}
                  width={barW}
                  height={base - top}
                  rx={5}
                  fill="none"
                  stroke="var(--track-border)"
                  strokeDasharray="3 3"
                />
                <text x={cx} y={height - 10} textAnchor="middle" fontSize={11} fill="var(--ink-muted)" className="tnum">
                  {label}
                </text>
              </g>
            );
          }
          const brass = column.score >= 850;
          return (
            <g key={column.date}>
              <rect
                data-testid="daily-score-bar"
                x={x}
                y={yFor(column.score)}
                width={barW}
                height={Math.max(2, base - yFor(column.score))}
                rx={5}
                fill={brass ? "var(--accent-brass)" : "var(--accent-emerald)"}
                fillOpacity={column.date === today ? 1 : 0.82}
              >
                <title>{`${column.date}: ${column.score}`}</title>
              </rect>
              {columns.length <= 7 || brass ? (
                <text
                  x={cx}
                  y={yFor(column.score) - 4}
                  textAnchor="middle"
                  fontSize={11}
                  fill={brass ? "var(--accent-brass)" : "var(--ink-secondary)"}
                  className="tnum"
                >
                  {formatCount(column.score)}
                </text>
              ) : null}
              <text
                x={cx}
                y={height - 10}
                textAnchor="middle"
                fontSize={11}
                fill={column.date === today ? "var(--ink-primary)" : "var(--ink-muted)"}
                className="tnum"
              >
                {label}
              </text>
            </g>
          );
        })}
        {!weekMode && linePoints.length > 1 ? (
          <polyline
            points={linePoints.join(" ")}
            fill="none"
            stroke="var(--ink-primary)"
            strokeOpacity={0.55}
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
        ) : null}
      </svg>
      <figcaption className="sr-only">{summary}</figcaption>
      <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[length:var(--text-2xs)] text-[var(--ink-muted)]">
        <li className="inline-flex items-center gap-1.5">
          <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-[var(--accent-emerald)]" />
          Daily 5 score
        </li>
        <li className="inline-flex items-center gap-1.5">
          <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-[var(--accent-brass)]" />
          850+ standout
        </li>
        {weekMode ? (
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] border border-dashed border-[var(--track-border)]" />
            Not played
          </li>
        ) : null}
      </ul>
      <ol className="sr-only">
        {columns.map((column) => (
          <li key={column.date}>
            {column.date.slice(5)} · {column.score === null ? "not played" : column.score}
          </li>
        ))}
      </ol>
    </figure>
  );
}

function Icon({ d, size = 14, color = "currentColor" }: { d: string; size?: number; color?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="shrink-0"
    >
      <path d={d} />
    </svg>
  );
}

function PencilIcon() {
  return <Icon d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" color="var(--ink-secondary)" />;
}
function FlameIcon() {
  return <Icon d="M12 3c1 3.5 4.5 5 4.5 9.5a4.5 4.5 0 0 1-9 0c0-2 1-3.2 2-4 .2 1.3.8 2 1.6 2.4C10.6 8.6 11 5.8 12 3z" size={12} color="var(--accent-brass)" />;
}
function LeafIcon() {
  return <Icon d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14zM5 19c3-4 6-7 10-9" size={12} color="var(--accent-emerald)" />;
}
function CompassIcon() {
  return <Icon d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15 9l-2 4-4 2 2-4z" size={12} color="var(--ink-secondary)" />;
}
function TargetIcon() {
  return <Icon d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM12 12h.01" size={13} color="var(--accent-emerald)" />;
}
function PinIcon() {
  return <Icon d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" size={16} color="var(--accent-emerald)" />;
}
function SparkIcon() {
  return <Icon d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" size={16} color="var(--accent-brass)" />;
}
function ChartIcon() {
  return <Icon d="M4 20h16M7 16v-5M12 16V7M17 16v-8" size={12} />;
}
function TrophyIcon() {
  return <Icon d="M7 4h10v4a5 5 0 0 1-10 0V4zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 13v4M8.5 20h7M10 17h4" size={12} />;
}
function ChevronIcon() {
  return <Icon d="M9 6l6 6-6 6" size={16} color="var(--ink-muted)" />;
}
function CopyIcon() {
  return <Icon d="M9 9h10v11H9zM5 15V4h10" size={15} />;
}
function ShareIcon() {
  return <Icon d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6" size={15} color="var(--ink-on-brass)" />;
}
