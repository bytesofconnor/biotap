"use client";

import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import {
  allowedSorts,
  defaultPeriodKey,
  recentDateKeys,
  recentMonthKeys,
  type RankingMode,
  type RankingPeriod,
  type RankingScope,
  type RankingSort,
  type RankingsHistoryPoint,
  type RankingsResponse,
} from "@/domain/rankings";
import { usePlayerStore } from "@/lib/player-store";
import {
  buildPersonalPeriodRecord,
  buildPersonalTrend,
  fetchRankings,
  personalHistoryAsRankHistory,
} from "@/lib/rankingsClient";
import { getPlayerKey } from "@/lib/storage";

const SCOPE_TABS: Array<{ id: RankingScope; label: string }> = [
  { id: "individuals", label: "Individuals" },
  { id: "groups", label: "Groups" },
];

const PERIOD_TABS: Array<{ id: RankingPeriod; label: string }> = [
  { id: "day", label: "Day" },
  { id: "month", label: "Month" },
  { id: "all", label: "All-Time" },
];

const MODE_TABS: Array<{ id: RankingMode; label: string }> = [
  { id: "daily", label: "Daily 5" },
  { id: "birds", label: "Birds" },
];

const SORT_LABELS: Record<RankingSort, string> = {
  points: "Points",
  avg: "Avg/day",
  streak: "Best Streak",
};

function TrendChart({
  points,
  valueKey,
  label,
}: {
  points: Array<{ periodKey: string; value: number | null }>;
  valueKey: string;
  label: string;
}) {
  const usable = points.filter((point) => point.value != null) as Array<{ periodKey: string; value: number }>;
  if (usable.length === 0) {
    return (
      <p className="text-sm text-[var(--ink-secondary)]" data-testid="rankings-trend-empty">
        Finish a Daily 5 to start a personal trend on this device.
      </p>
    );
  }
  const width = 320;
  const height = 120;
  const values = usable.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);
  const coords = usable.map((point, index) => {
    const x = usable.length === 1 ? width / 2 : (index / (usable.length - 1)) * (width - 16) + 8;
    const y = height - 12 - ((point.value - min) / span) * (height - 24);
    return `${x},${y}`;
  });
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      data-testid="rankings-trend-chart"
      className="h-32 w-full max-w-full"
    >
      <polyline fill="none" stroke="#E5B35C" strokeWidth="2.5" points={coords.join(" ")} />
      {usable.map((point, index) => {
        const [x, y] = coords[index]!.split(",");
        return <circle key={`${valueKey}-${point.periodKey}`} cx={x} cy={y} r="3" fill="#F2F5F0" />;
      })}
    </svg>
  );
}

function TabList<T extends string>({
  label,
  value,
  options,
  onChange,
  testId,
}: {
  label: string;
  value: T;
  options: Array<{ id: T; label: string }>;
  onChange: (next: T) => void;
  testId: string;
}) {
  return (
    <div role="tablist" aria-label={label} data-testid={testId} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={selected}
            className={`btn-toggle inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full px-4 text-sm ${
              selected ? "border-[var(--border-accent)] bg-[var(--accent-brass-tint)] text-[var(--accent-brass)]" : ""
            }`}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function RankingsView() {
  const { runs, displayName } = usePlayerStore();
  const [scope, setScope] = useState<RankingScope>("individuals");
  const [period, setPeriod] = useState<RankingPeriod>("day");
  const [mode, setMode] = useState<RankingMode>("daily");
  const [sort, setSort] = useState<RankingSort>("points");
  const [periodKey, setPeriodKey] = useState(() => defaultPeriodKey("day"));
  const [remote, setRemote] = useState<RankingsResponse | null>(null);
  const [status, setStatus] = useState("Loading field rankings");

  const sorts = allowedSorts(period, scope);
  const activeSort = sorts.includes(sort) ? sort : "points";
  const periodOptions = period === "day" ? recentDateKeys(14) : period === "month" ? recentMonthKeys(12) : ["all"];
  const activePeriodKey = period === "all" ? "all" : periodKey;

  const personal = useMemo(
    () => buildPersonalPeriodRecord(runs, mode, period, activePeriodKey),
    [runs, mode, period, activePeriodKey],
  );
  const personalTrend = useMemo(
    () => buildPersonalTrend(runs, mode, period, activePeriodKey),
    [runs, mode, period, activePeriodKey],
  );

  useEffect(() => {
    let cancelled = false;
    void fetchRankings({
      scope,
      period,
      periodKey: activePeriodKey,
      mode,
      sort: activeSort,
      playerKey: getPlayerKey(),
    })
      .then((payload) => {
        if (cancelled) return;
        setRemote(payload);
        if (!payload.live) {
          setStatus("Live global rankings are offline. Showing your notebook on this device.");
        } else if (!payload.percentilePublished) {
          setStatus("Early field: percentiles publish after 8 ranked finishes.");
        } else {
          setStatus(`${payload.totalRanked} ranked ${scope === "groups" ? "circles" : "naturalists"}`);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setRemote(null);
        setStatus("Live global rankings are offline. Showing your notebook on this device.");
      });
    return () => {
      cancelled = true;
    };
  }, [scope, period, activePeriodKey, mode, activeSort]);

  const live = Boolean(remote?.live);
  const history: RankingsHistoryPoint[] =
    live && remote?.history.length ? remote.history : personalHistoryAsRankHistory(personalTrend);
  const chartPoints = history.map((point) => ({
    periodKey: point.periodKey,
    value: live && point.rank != null ? point.rank : point.score,
  }));

  return (
    <AppShell>
      <div className="flex min-w-0 flex-col gap-5 overflow-x-hidden" data-testid="rankings-page">
        <section className="topo-card rounded-[28px] p-[var(--pad-card)]">
          <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
            FIELD SCIENTIST RANKINGS
          </p>
          <h1 className="mt-2 font-serif text-[length:var(--text-2xl)] text-[var(--ink-primary)]">Rankings</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
            Official Daily 5 and Birds finishes, scored once per UTC day. Replays stay in the notebook and never rewrite
            the ladder.
          </p>
        </section>

        <section className="flex min-w-0 flex-col gap-3">
          <TabList
            label="Ranking scope"
            value={scope}
            options={SCOPE_TABS}
            onChange={(next) => {
              setScope(next);
              setSort("points");
            }}
            testId="rankings-scope"
          />
          <TabList
            label="Time window"
            value={period}
            options={PERIOD_TABS}
            onChange={(next) => {
              setPeriod(next);
              setPeriodKey(defaultPeriodKey(next));
              setSort("points");
            }}
            testId="rankings-period"
          />
          <TabList label="Puzzle mode" value={mode} options={MODE_TABS} onChange={setMode} testId="rankings-mode" />
          {sorts.length > 1 ? (
            <label className="flex min-h-11 items-center gap-2 text-sm text-[var(--ink-secondary)]">
              Sort
              <select
                className="min-h-11 cursor-pointer rounded-full border border-[var(--border-control)] bg-transparent px-3 text-[var(--ink-primary)]"
                value={activeSort}
                onChange={(event) => setSort(event.target.value as RankingSort)}
                data-testid="rankings-sort"
              >
                {sorts.map((option) => (
                  <option key={option} value={option}>
                    {SORT_LABELS[option]}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {period !== "all" ? (
            <label className="flex min-h-11 items-center gap-2 text-sm text-[var(--ink-secondary)]">
              Period
              <select
                className="min-h-11 max-w-full cursor-pointer rounded-full border border-[var(--border-control)] bg-transparent px-3 text-[var(--ink-primary)]"
                value={activePeriodKey}
                onChange={(event) => setPeriodKey(event.target.value)}
                data-testid="rankings-period-key"
              >
                {periodOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </section>

        <p className="text-sm text-[var(--ink-secondary)]" aria-live="polite" data-testid="rankings-status">
          {status}
        </p>

        <section className="topo-card rounded-[24px] p-4" data-testid="rankings-standing">
          <h2 className="font-serif text-[length:var(--text-lg)] text-[var(--ink-primary)]">Your Standing</h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">{displayName}</p>
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <dt className="text-xs tracking-[0.08em] text-[var(--ink-muted)]">SCORE</dt>
              <dd className="tnum mt-1 text-lg text-[var(--ink-primary)]">
                {live && remote?.viewer?.primaryScore != null
                  ? remote.viewer.primaryScore
                  : (personal.primaryScore ?? "—")}
              </dd>
            </div>
            <div>
              <dt className="text-xs tracking-[0.08em] text-[var(--ink-muted)]">RANK</dt>
              <dd className="tnum mt-1 text-lg text-[var(--ink-primary)]">
                {live && remote?.viewer?.rank != null ? `#${remote.viewer.rank}` : "Unlisted"}
              </dd>
            </div>
            <div>
              <dt className="text-xs tracking-[0.08em] text-[var(--ink-muted)]">DELTA</dt>
              <dd className="mt-1 text-lg text-[var(--ink-primary)]">{live ? (remote?.viewer?.delta ?? "—") : "—"}</dd>
            </div>
            <div>
              <dt className="text-xs tracking-[0.08em] text-[var(--ink-muted)]">
                {period === "day" ? "TIER" : "DAYS"}
              </dt>
              <dd className="mt-1 text-lg text-[var(--ink-primary)]">
                {period === "day" ? (personal.scoreTier ?? "—") : personal.daysPlayed}
              </dd>
            </div>
          </dl>
          {personal.avgPerDay != null && period !== "day" ? (
            <p className="mt-3 text-sm text-[var(--ink-secondary)]">
              Notebook average {personal.avgPerDay}
              {personal.eligibleAvg ? "" : period === "month" ? " · Avg/day publishes after 3 days" : " · Career avg publishes after 5 dailies"}
              {period === "all" ? ` · Best streak ${personal.bestStreak}` : ""}
            </p>
          ) : null}
          {remote?.viewer?.invitePrompt ? (
            <p className="mt-3 text-sm text-[var(--accent-brass)]">{remote.viewer.invitePrompt}</p>
          ) : null}
          <div className="mt-4">
            <TrendChart
              points={chartPoints}
              valueKey={live ? "rank" : "score"}
              label={live ? "Rank and percentile trajectory" : "Personal score trend from this device"}
            />
          </div>
        </section>

        <section className="topo-card min-w-0 overflow-x-hidden rounded-[24px] p-4">
          <h2 className="font-serif text-[length:var(--text-lg)] text-[var(--ink-primary)]">
            {scope === "groups" ? "Group ladder" : "Individual ladder"}
          </h2>
          {!live ? (
            <div className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]" data-testid="rankings-offline">
              <p>
                {scope === "groups"
                  ? "Group ladders publish when the live field is connected. Circles on this device stay private until then."
                  : "Global rankings publish when the live field is connected. No rival names or scores are invented in the meantime."}
              </p>
              {personal.daysPlayed > 0 ? (
                <p className="mt-2" data-testid="rankings-personal-history">
                  Your notebook: {personal.totalPoints} points across {personal.daysPlayed}{" "}
                  {personal.daysPlayed === 1 ? "finish" : "finishes"}
                  {personal.scoreTier ? ` · ${personal.scoreTier}` : ""}.
                </p>
              ) : (
                <p className="mt-2">Play today’s puzzle to record a personal finish on this device.</p>
              )}
            </div>
          ) : remote && remote.rows.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--ink-secondary)]" data-testid="rankings-empty-live">
              No ranked {scope === "groups" ? "circles" : "naturalists"} yet for this window.
            </p>
          ) : (
            <div className="mt-3 min-w-0">
              <table className="w-full table-fixed border-collapse text-left text-sm" data-testid="rankings-table">
                <thead>
                  <tr className="text-xs tracking-[0.08em] text-[var(--ink-muted)]">
                    <th className="w-12 py-2 font-medium">#</th>
                    <th className="w-16 py-2 font-medium">Δ</th>
                    <th className="py-2 font-medium">Name</th>
                    <th className="w-20 py-2 text-right font-medium">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {remote?.rows.map((row) => (
                    <tr key={`${row.rank}-${row.displayName}`} className="border-t border-[var(--border-subtle)]">
                      <td className="tnum py-3 text-[var(--ink-primary)]">{row.rank}</td>
                      <td className="py-3 text-[var(--ink-secondary)]">{row.delta}</td>
                      <td className="min-w-0 py-3">
                        <div className="truncate text-[var(--ink-primary)]">{row.displayName}</div>
                        <div className="truncate text-xs text-[var(--ink-muted)]">
                          {row.activeLabel ?? row.secondaryMetric}
                        </div>
                      </td>
                      <td className="tnum py-3 text-right text-[var(--ink-primary)]">{row.primaryScore}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
