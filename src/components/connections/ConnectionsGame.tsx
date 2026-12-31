"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AppShell } from "@/components/AppShell";
import { ConnectionsPeek } from "@/components/connections/ConnectionsPeek";
import { ConnectionsTaxonGlyph } from "@/components/connections/ConnectionsTaxonGlyph";
import { NextDailyMode } from "@/components/NextDailyMode";
import { getSpecies } from "@/data";
import { addDays, isIsoDate } from "@/domain/daily";
import {
  CONNECTIONS_GROUP_COUNT,
  CONNECTIONS_GROUP_SIZE,
  CONNECTIONS_MAX_MISTAKES,
  CONNECTIONS_PUZZLES,
  CONNECTIONS_TILE_COUNT,
  CONNECTIONS_TIER_META,
  connectionsModeScore,
  connectionsPuzzleForDate,
  connectionsPuzzleNumber,
  connectionsSilhouetteFor,
  evaluateConnectionsGuess,
  formatConnectionsShareText,
  groupForSpecies,
  nextConnectionsHintGroup,
  remainingSpeciesIds,
  shuffleSpeciesIds,
  shuffledSpeciesIds,
  speciesIdsForPuzzle,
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
    hintedGroupIds: [],
    status: "playing",
  };
}

function runFitsPuzzle(run: ConnectionsRun, puzzle: ConnectionsPuzzle): boolean {
  if (run.puzzleId !== puzzle.id) return false;
  const ids = new Set(speciesIdsForPuzzle(puzzle));
  return [...run.remaining, ...run.selected, ...run.guesses.flatMap((guess) => guess.speciesIds)].every((id) => ids.has(id));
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
  const run = saved && runFitsPuzzle(saved, puzzle) ? saved : freshRun(date, puzzle);
  const streak = store.streak.current;
  const [toast, setToast] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [percentileCopy, setPercentileCopy] = useState<string | null>(null);
  const [submittedKey, setSubmittedKey] = useState<string | null>(null);
  const [peekId, setPeekId] = useState<string | null>(null);
  const [peekDetailed, setPeekDetailed] = useState(false);
  const submitLock = useRef(false);
  const syncedKey = useRef<string | null>(null);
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
  const hintedGroups = (run.hintedGroupIds ?? [])
    .map((id) => puzzle.groups.find((group) => group.id === id))
    .filter((group): group is ConnectionsGroup => group != null && !run.solvedGroupIds.includes(group.id));

  const mistakesLeft = Math.max(0, CONNECTIONS_MAX_MISTAKES - run.mistakes);
  const playing = run.status === "playing";
  const selectedCount = run.selected.length;
  const solvedCount = run.status === "won" ? CONNECTIONS_GROUP_COUNT : run.solvedGroupIds.length;
  const hintAvailable = Boolean(nextConnectionsHintGroup(puzzle, run.solvedGroupIds, run.hintedGroupIds ?? []));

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
      maxScore: CONNECTIONS_GROUP_COUNT,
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
    setPeekId(speciesId);
    setPeekDetailed(false);
    persist({
      ...run,
      selected: run.selected.includes(speciesId)
        ? run.selected.filter((id) => id !== speciesId)
        : run.selected.length >= CONNECTIONS_GROUP_SIZE
          ? run.selected
          : [...run.selected, speciesId],
    });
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

  function revealTheme() {
    if (!playing) return;
    const next = nextConnectionsHintGroup(puzzle, run.solvedGroupIds, run.hintedGroupIds ?? []);
    if (!next) return;
    persist({
      ...run,
      hintedGroupIds: [...(run.hintedGroupIds ?? []), next.id],
    });
  }

  function submitGuess() {
    if (!playing || run.selected.length !== CONNECTIONS_GROUP_SIZE || submitLock.current) return;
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
      if (solvedGroupIds.length === CONNECTIONS_GROUP_COUNT - 1) {
        const last = puzzle.groups.find((group) => !solvedGroupIds.includes(group.id));
        if (last) solvedGroupIds.push(last.id);
        remaining = [];
        status = "won";
      } else if (solvedGroupIds.length === CONNECTIONS_GROUP_COUNT) {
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
      setPeekId(null);
      setPeekDetailed(false);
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
    solvedCount: run.status === "won" ? CONNECTIONS_GROUP_COUNT : run.solvedGroupIds.length,
    won: run.status === "won",
    origin: typeof window === "undefined" ? undefined : window.location.origin,
  });
  const connectionsShareImage = connectionsResultShareCardPath({
    puzzleNumber,
    solved: run.status === "won" ? CONNECTIONS_GROUP_COUNT : run.solvedGroupIds.length,
    mistakes: run.mistakes,
    won: run.status === "won",
    rows: run.guesses.map((guess) =>
      guess.speciesIds.slice(0, CONNECTIONS_GROUP_SIZE).map((speciesId) => groupForSpecies(puzzle, speciesId)?.tier ?? 1),
    ),
    origin: typeof window === "undefined" ? undefined : window.location.origin,
  });

  function shareResult() {
    setShareOpen(true);
  }

  const pastDates = Array.from({ length: Math.min(14, CONNECTIONS_PUZZLES.length) }, (_, index) => addDays(today, -(index + 1)));
  const peekSpecies = peekId ? getSpecies(peekId) : null;

  if (!hydrated) {
    return (
      <AppShell>
        <div className="mx-auto grid min-h-[50dvh] w-full max-w-[560px] gap-3" data-testid="connections-loading">
          <div className="h-8 w-48 animate-pulse rounded-full bg-white/10" />
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: CONNECTIONS_TILE_COUNT }, (_, index) => (
              <div key={index} className="min-h-[7.5rem] animate-pulse rounded-[16px] bg-white/8" />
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
          <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">Find three groups of three.</p>
        </header>

        <div className="mb-1.5 flex items-center justify-between gap-3 text-sm text-[var(--ink-secondary)]">
          <p data-testid="connections-mistakes">Mistakes remaining</p>
          <div
            className="flex items-center gap-1.5"
            role="img"
            aria-label={`${mistakesLeft} mistake${mistakesLeft === 1 ? "" : "s"} remaining`}
          >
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
            Groups found {solvedCount}/{CONNECTIONS_GROUP_COUNT}
          </p>
          {playing ? (
            <div className="flex items-center gap-2">
              <p data-testid="connections-selected-count" aria-live="polite">
                {selectedCount}/{CONNECTIONS_GROUP_SIZE} selected
              </p>
              <button
                type="button"
                data-testid="connections-inspect"
                aria-label={selectedCount === 1 ? `Inspect ${getSpecies(run.selected[0]!).commonName}` : "Inspect selected species"}
                disabled={selectedCount !== 1}
                onClick={() => {
                  if (selectedCount === 1) {
                    setPeekId(run.selected[0]!);
                    setPeekDetailed(true);
                  }
                }}
                className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              >
                Inspect
              </button>
            </div>
          ) : null}
        </div>

        <ConnectionsPeek
          species={peekSpecies}
          detailed={peekDetailed}
          onClose={() => {
            setPeekId(null);
            setPeekDetailed(false);
          }}
        />

        {hintedGroups.length > 0 ? (
          <div className="mb-2 grid gap-2" data-testid="connections-hints">
            {hintedGroups.map((group) => (
              <p
                key={group.id}
                data-testid={`connections-hint-${group.tier}`}
                className="rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                Hint · {group.title}
              </p>
            ))}
          </div>
        ) : null}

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
              className={`connections-grid grid grid-cols-3 gap-2 ${shake ? "connections-shake" : ""}`}
              data-testid="connections-grid"
              role="group"
              aria-label="Species tiles"
            >
              {run.remaining.map((speciesId) => {
                const species = getSpecies(speciesId);
                const selected = run.selected.includes(speciesId);
                const silhouette = connectionsSilhouetteFor(species);
                return (
                  <button
                    key={speciesId}
                    type="button"
                    data-testid={`connections-tile-${speciesId}`}
                    aria-pressed={selected}
                    aria-label={`${species.commonName}${selected ? ", selected" : ""}`}
                    onClick={() => toggleTile(speciesId)}
                    className={`connections-tile cursor-pointer ${selected ? "is-selected" : ""}`}
                  >
                    <span className="connections-tile-glyph text-[var(--accent-brass)]">
                      <ConnectionsTaxonGlyph kind={silhouette} />
                    </span>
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
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                data-testid="connections-hint"
                aria-label="Reveal 1 theme hint"
                onClick={revealTheme}
                disabled={!hintAvailable}
                className="btn-ghost inline-flex min-h-11 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              >
                Hint
              </button>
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
                aria-label="Clear selected tiles"
                onClick={deselectAll}
                className="btn-ghost inline-flex min-h-11 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-2 text-sm"
              >
                Clear
              </button>
              <button
                type="button"
                data-testid="connections-submit"
                aria-label={
                  selectedCount === CONNECTIONS_GROUP_SIZE
                    ? "Submit three selected species"
                    : `Pick ${CONNECTIONS_GROUP_SIZE - selectedCount}, select ${CONNECTIONS_GROUP_SIZE - selectedCount} more species`
                }
                onClick={submitGuess}
                disabled={selectedCount !== CONNECTIONS_GROUP_SIZE || submittedKey === selectedKey}
                className="btn-primary inline-flex min-h-11 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-2 text-sm disabled:cursor-not-allowed"
              >
                {selectedCount === CONNECTIONS_GROUP_SIZE ? "Submit" : `Pick ${CONNECTIONS_GROUP_SIZE - selectedCount}`}
              </button>
            </div>
          </div>
        ) : (
          <section className="topo-card mt-2 rounded-[var(--radius-card)] p-4" data-testid="connections-result">
            <h2 className="font-serif text-[length:var(--text-lg)]">{run.status === "won" ? "Grid solved" : "Out of guesses"}</h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              {run.status === "won"
                ? `You found all three groups with ${run.mistakes} mistake${run.mistakes === 1 ? "" : "s"}.`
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
              filename={`wallacea-connections-${puzzleNumber}.png`}
              shareTitle={`Wallacea Connections #${puzzleNumber}`}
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
