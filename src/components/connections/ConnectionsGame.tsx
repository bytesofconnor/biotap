"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AppShell } from "@/components/AppShell";
import { ConnectionsInspect } from "@/components/connections/ConnectionsInspect";
import { NextDailyMode } from "@/components/NextDailyMode";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import { getSpecies } from "@/data";
import { addDays, isIsoDate } from "@/domain/daily";
import {
  CONNECTIONS_MAX_MISTAKES,
  CONNECTIONS_PUZZLES,
  CONNECTIONS_TIER_META,
  connectionsModeScore,
  connectionsPuzzleForDate,
  connectionsPuzzleNumber,
  evaluateConnectionsGuess,
  formatConnectionsShareText,
  groupForSpecies,
  remainingSpeciesIds,
  shuffleSpeciesIds,
  shuffledSpeciesIds,
  todayConnectionsDate,
  type ConnectionsGroup,
  type ConnectionsPuzzle,
} from "@/domain/connections";
import {
  readConnectionsServerSnapshot,
  readConnectionsSnapshot,
  saveConnectionsRun,
  subscribeConnectionsStore,
  type ConnectionsRun,
} from "@/lib/connectionsStorage";
import { fetchModeDailyStanding, persistModeRunRemote } from "@/lib/convexModeRuns";
import { ShareArtifactSheet } from "@/components/ShareArtifactSheet";
import { connectionsResultShareCardPath } from "@/lib/shareCardParams";

function resolveDate(raw: string | null, today: string): string {
  if (raw && isIsoDate(raw) && raw <= today) return raw;
  return today;
}

function freshRun(date: string, puzzle: ConnectionsPuzzle): ConnectionsRun {
  return {
    date,
    puzzleId: puzzle.id,
    selected: [],
    remaining: shuffledSpeciesIds(puzzle, date),
    shuffleNonce: 0,
    solvedGroupIds: [],
    mistakes: 0,
    guesses: [],
    status: "playing",
  };
}

export function ConnectionsGame() {
  const searchParams = useSearchParams();
  const today = todayConnectionsDate();
  const date = resolveDate(searchParams.get("date"), today);
  const puzzle = connectionsPuzzleForDate(date);
  const puzzleNumber = connectionsPuzzleNumber(date);
  const isDaily = date === today;

  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const store = useSyncExternalStore(subscribeConnectionsStore, readConnectionsSnapshot, readConnectionsServerSnapshot);
  const saved = store.runs[date];
  const run = saved && saved.puzzleId === puzzle.id ? saved : freshRun(date, puzzle);
  const streak = store.streak.current;
  const [toast, setToast] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [percentileCopy, setPercentileCopy] = useState<string | null>(null);
  const [submittedKey, setSubmittedKey] = useState<string | null>(null);
  const [inspectId, setInspectId] = useState<string | null>(null);
  const submitLock = useRef(false);
  const syncedKey = useRef<string | null>(null);
  const pressTimer = useRef<number | null>(null);
  const longPressed = useRef(false);
  const selectedKey = run.selected.join("|");

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 1800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    submitLock.current = false;
  }, [run.guesses.length, run.status, selectedKey]);

  const visibleIds = run.status === "playing" ? run.solvedGroupIds : puzzle.groups.map((group) => group.id);
  const solvedGroups = visibleIds
    .map((id) => puzzle.groups.find((group) => group.id === id))
    .filter((group): group is ConnectionsGroup => Boolean(group));

  const mistakesLeft = Math.max(0, CONNECTIONS_MAX_MISTAKES - run.mistakes);
  const playing = run.status === "playing";
  const selectedCount = run.selected.length;
  const solvedCount = run.status === "won" ? 4 : run.solvedGroupIds.length;

  useEffect(() => {
    if (!isDaily || playing || !run.completedAt) return;
    const key = `${date}:${run.completedAt}`;
    if (syncedKey.current === key) return;
    syncedKey.current = key;
    const score = connectionsModeScore(solvedCount, run.status === "won");
    void persistModeRunRemote({
      mode: "connections",
      dateKey: date,
      score,
      maxScore: 4,
      perfectCount: run.status === "won" && run.mistakes === 0 ? 1 : 0,
      mistakes: run.mistakes,
      detailJson: JSON.stringify({
        puzzleId: puzzle.id,
        solvedGroupIds: run.solvedGroupIds,
        guesses: run.guesses.map((guess) => guess.speciesIds),
      }),
      completedAt: run.completedAt,
    });
    let cancelled = false;
    void fetchModeDailyStanding("connections", date, score).then((standing) => {
      if (!cancelled) setPercentileCopy(standing.betterThanCopy);
    });
    return () => {
      cancelled = true;
    };
  }, [date, isDaily, playing, puzzle.id, run.completedAt, run.guesses, run.mistakes, run.solvedGroupIds, run.status, solvedCount]);

  function persist(next: ConnectionsRun) {
    saveConnectionsRun(next, today);
  }

  function toggleTile(speciesId: string) {
    if (!playing || !run.remaining.includes(speciesId)) return;
    persist({
      ...run,
      selected: run.selected.includes(speciesId)
        ? run.selected.filter((id) => id !== speciesId)
        : run.selected.length >= 4
          ? run.selected
          : [...run.selected, speciesId],
    });
  }

  function clearPressTimer() {
    if (pressTimer.current != null) {
      window.clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  }

  function startInspectPress(speciesId: string) {
    clearPressTimer();
    longPressed.current = false;
    pressTimer.current = window.setTimeout(() => {
      longPressed.current = true;
      setInspectId(speciesId);
    }, 420);
  }

  function shuffleTiles() {
    if (!playing) return;
    const shuffleNonce = (run.shuffleNonce ?? 0) + 1;
    persist({
      ...run,
      shuffleNonce,
      remaining: shuffleSpeciesIds(run.remaining, `connections-shuffle:${date}:${shuffleNonce}`),
    });
  }

  function deselectAll() {
    if (!playing) return;
    persist({ ...run, selected: [] });
  }

  function submitGuess() {
    if (!playing || run.selected.length !== 4 || submitLock.current) return;
    if (submittedKey === selectedKey) return;
    submitLock.current = true;
    setSubmittedKey(selectedKey);
    const result = evaluateConnectionsGuess(puzzle, run.selected, run.solvedGroupIds, run.guesses.map((guess) => guess.speciesIds));
    if (result.kind === "invalid") {
      submitLock.current = false;
      return;
    }
    if (result.kind === "already-guessed") {
      setToast("Already guessed");
      submitLock.current = false;
      return;
    }

    const guesses = [...run.guesses, { speciesIds: [...run.selected] }];
    if (result.kind === "correct") {
      const solvedGroupIds = [...run.solvedGroupIds, result.group.id];
      let remaining = remainingSpeciesIds(puzzle, solvedGroupIds);
      let status: ConnectionsRun["status"] = "playing";
      if (solvedGroupIds.length === 3) {
        const last = puzzle.groups.find((group) => !solvedGroupIds.includes(group.id));
        if (last) solvedGroupIds.push(last.id);
        remaining = [];
        status = "won";
      } else if (solvedGroupIds.length === 4) {
        remaining = [];
        status = "won";
      }
      persist({
        ...run,
        selected: [],
        remaining,
        solvedGroupIds,
        guesses,
        status,
        completedAt: status === "won" ? new Date().toISOString() : run.completedAt,
      });
      return;
    }

    const mistakes = run.mistakes + 1;
    const lost = mistakes >= CONNECTIONS_MAX_MISTAKES;
    setShake(true);
    window.setTimeout(() => setShake(false), 420);
    setToast(result.kind === "one-away" ? "One away!" : "Not a group");
    persist({
      ...run,
      selected: lost ? [] : run.selected,
      remaining: lost ? [] : run.remaining,
      solvedGroupIds: run.solvedGroupIds,
      mistakes,
      guesses,
      status: lost ? "lost" : "playing",
      completedAt: lost ? new Date().toISOString() : run.completedAt,
    });
  }

  const connectionsShareText = formatConnectionsShareText({
    puzzleNumber,
    guesses: run.guesses,
    puzzle,
    solvedCount: run.status === "won" ? 4 : run.solvedGroupIds.length,
    won: run.status === "won",
    origin: typeof window === "undefined" ? undefined : window.location.origin,
  });
  const connectionsShareImage = connectionsResultShareCardPath({
    puzzleNumber,
    solved: run.status === "won" ? 4 : run.solvedGroupIds.length,
    mistakes: run.mistakes,
    won: run.status === "won",
    rows: run.guesses.map((guess) =>
      guess.speciesIds.slice(0, 4).map((speciesId) => groupForSpecies(puzzle, speciesId)?.tier ?? 1),
    ),
    origin: typeof window === "undefined" ? undefined : window.location.origin,
  });

  function shareResult() {
    setShareOpen(true);
  }

  const pastDates = Array.from({ length: Math.min(14, CONNECTIONS_PUZZLES.length) }, (_, index) => addDays(today, -(index + 1)));

  if (!hydrated) {
    return (
      <AppShell>
        <div className="mx-auto grid min-h-[50dvh] w-full max-w-[560px] gap-3" data-testid="connections-loading">
          <div className="h-8 w-48 animate-pulse rounded-full bg-white/10" />
          <div className="grid grid-cols-4 gap-1">
            {Array.from({ length: 16 }, (_, index) => (
              <div key={index} className="aspect-square animate-pulse rounded-[12px] bg-white/8" />
            ))}
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="connections-page mx-auto w-full max-w-[560px]" data-testid="connections-page">
        <header className="mb-1.5">
          <h1 className="font-serif text-[1.45rem] leading-tight">BioConnections</h1>
          <p className="tnum mt-0.5 text-sm text-[var(--ink-secondary)]" data-testid="connections-meta">
            #{puzzleNumber} · {isDaily ? "Today" : date}
            {isDaily ? ` · Streak ${streak}` : ""}
          </p>
          <p className="mt-0.5 truncate text-sm text-[var(--ink-secondary)]">Find four groups of four.</p>
        </header>

        <div className="mb-1.5 flex items-center justify-between gap-3 text-sm text-[var(--ink-secondary)]">
          <p data-testid="connections-mistakes">Mistakes remaining</p>
          <div className="flex items-center gap-1.5" role="img" aria-label={`${mistakesLeft} mistakes remaining`}>
            {Array.from({ length: CONNECTIONS_MAX_MISTAKES }, (_, index) => (
              <span
                key={index}
                className={`h-2.5 w-2.5 rounded-full ${index < mistakesLeft ? "bg-[var(--accent-brass)]" : "bg-[var(--track-border)]"}`}
              />
            ))}
          </div>
        </div>

        <div className="mb-1.5 flex items-center justify-between gap-3 text-sm text-[var(--ink-secondary)]">
          <p data-testid="connections-progress">
            Groups found {solvedCount}/4
          </p>
          {playing ? (
            <div className="flex items-center gap-2">
              <p data-testid="connections-selected-count" aria-live="polite">
                {selectedCount}/4 selected
              </p>
              <button
                type="button"
                data-testid="connections-inspect"
                aria-label={selectedCount === 1 ? `Inspect ${getSpecies(run.selected[0]!).commonName}` : "Inspect selected species"}
                disabled={selectedCount !== 1}
                onClick={() => {
                  if (selectedCount === 1) setInspectId(run.selected[0]!);
                }}
                className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              >
                Inspect
              </button>
            </div>
          ) : null}
        </div>

        <div className={`relative grid gap-2 ${solvedGroups.length > 0 ? "mb-2" : ""}`} data-testid="connections-solved">
          {solvedGroups.map((group) => {
            const meta = CONNECTIONS_TIER_META[group.tier];
            return (
              <article
                key={group.id}
                className="connections-banner rounded-2xl px-3 py-3"
                style={{ background: meta.amber, color: meta.ink }}
                data-testid={`connections-banner-${group.tier}`}
              >
                <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em]">{group.title.toUpperCase()}</p>
                <p className="mt-1 text-sm font-semibold leading-snug">
                  {group.speciesIds.map((id) => getSpecies(id).commonName).join(" · ")}
                </p>
                <p className="mt-2 text-[length:var(--text-2xs)] font-semibold tracking-[0.08em]">FIELD INSIGHT</p>
                <p className="mt-0.5 text-sm leading-snug opacity-90">{group.insight}</p>
              </article>
            );
          })}
        </div>

        {playing ? (
          <div className="relative">
            {toast ? (
              <div
                role="status"
                data-testid="connections-toast"
                className="connections-toast pointer-events-none absolute left-1/2 top-2 z-10 -translate-x-1/2 rounded-full px-4 py-2 text-sm font-semibold"
              >
                {toast}
              </div>
            ) : null}
            <div
              className={`connections-grid grid grid-cols-4 gap-0.5 ${shake ? "connections-shake" : ""}`}
              data-testid="connections-grid"
              role="group"
              aria-label="Species tiles"
            >
              {run.remaining.map((speciesId) => {
                const species = getSpecies(speciesId);
                const selected = run.selected.includes(speciesId);
                return (
                  <button
                    key={speciesId}
                    type="button"
                    data-testid={`connections-tile-${speciesId}`}
                    aria-pressed={selected}
                    aria-label={`${species.commonName}${selected ? ", selected" : ""}`}
                    onClick={() => {
                      if (longPressed.current) {
                        longPressed.current = false;
                        return;
                      }
                      toggleTile(speciesId);
                    }}
                    onPointerDown={() => startInspectPress(speciesId)}
                    onPointerUp={clearPressTimer}
                    onPointerCancel={clearPressTimer}
                    className={`connections-tile cursor-pointer ${selected ? "is-selected" : ""}`}
                  >
                    <span className="connections-tile-photo">
                      <SpecimenPhoto
                        speciesId={species.id}
                        src={species.media.photoThumbUrl || species.media.photoUrl}
                        alt=""
                        variant="thumb"
                      />
                    </span>
                    <span className="connections-tile-scrim" aria-hidden="true" />
                    <span className="connections-tile-name">{species.commonName}</span>
                    {selected ? (
                      <span className="connections-tile-check" aria-hidden="true">
                        ✓
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : toast ? (
          <div
            role="status"
            data-testid="connections-toast"
            className="connections-toast mb-3 w-fit rounded-full px-4 py-2 text-sm font-semibold"
          >
            {toast}
          </div>
        ) : null}

        {playing ? (
          <div className="connections-actions">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                data-testid="connections-shuffle"
                aria-label="Shuffle remaining tiles"
                onClick={shuffleTiles}
                className="btn-ghost inline-flex min-h-11 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-2 text-sm"
              >
                Shuffle
              </button>
              <button
                type="button"
                data-testid="connections-deselect"
                aria-label="Deselect all tiles"
                onClick={deselectAll}
                className="btn-ghost inline-flex min-h-11 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-2 text-sm"
              >
                Deselect All
              </button>
              <button
                type="button"
                data-testid="connections-submit"
                aria-label={
                  selectedCount === 4
                    ? "Submit four selected species"
                    : `Pick ${4 - selectedCount}, select ${4 - selectedCount} more species`
                }
                onClick={submitGuess}
                disabled={selectedCount !== 4 || submittedKey === selectedKey}
                className="btn-primary inline-flex min-h-11 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-2 text-sm disabled:cursor-not-allowed"
              >
                {selectedCount === 4 ? "Submit" : `Pick ${4 - selectedCount}`}
              </button>
            </div>
          </div>
        ) : (
          <section className="topo-card mt-2 rounded-[24px] p-4" data-testid="connections-result">
            <h2 className="font-serif text-[length:var(--text-lg)]">{run.status === "won" ? "Grid solved" : "Out of guesses"}</h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              {run.status === "won"
                ? `You found all four groups with ${run.mistakes} mistake${run.mistakes === 1 ? "" : "s"}.`
                : "The field notes are open now. Come back tomorrow for a new grid."}
            </p>
            {isDaily && percentileCopy ? (
              <p
                data-testid="connections-community-percentile"
                className="mt-2 inline-flex min-h-9 items-center rounded-full border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-3 text-sm font-semibold text-[var(--accent-brass)]"
              >
                {percentileCopy}
              </p>
            ) : null}
            <button
              type="button"
              className="mt-4 inline-flex min-h-11 cursor-pointer items-center rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
              data-testid="connections-share"
              aria-label="Share BioConnections result"
              onClick={shareResult}
            >
              Share result
            </button>
            <ShareArtifactSheet
              open={shareOpen}
              onClose={() => setShareOpen(false)}
              imageUrl={connectionsShareImage}
              filename={`biotap-connections-${puzzleNumber}.png`}
              shareTitle={`BioTap Connections #${puzzleNumber}`}
              shareText={connectionsShareText}
              heading="Share BioConnections dispatch"
            />
            {isDaily ? (
              <NextDailyMode
                href="/cousins"
                title="Relatives or Lookalikes?"
                detail="Swivel two lookalikes and call close family or distant branches."
              />
            ) : null}
          </section>
        )}

        <ConnectionsInspect
          species={inspectId ? getSpecies(inspectId) : null}
          onClose={() => setInspectId(null)}
        />

        <section className="mt-6">
          <h2 className="font-serif text-[length:var(--text-lg)]">Past grids</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href="/connections"
              className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-sm"
            >
              Today
            </Link>
            {pastDates.map((past) => (
              <Link
                key={past}
                href={`/connections?date=${past}`}
                className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-sm"
              >
                {past.slice(5)}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
