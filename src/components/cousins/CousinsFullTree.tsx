"use client";

import { useMemo, useState } from "react";
import { TaxonTraitDiagram } from "@/components/art/TaxonTraitDiagrams";
import { CousinsBranchPeek } from "@/components/cousins/CousinsBranchPeek";
import type { CousinsPair } from "@/domain/cousinsOrTwins";
import {
  cousinsCloseness,
  cousinsDivergenceRank,
  cousinsExploreBranches,
  cousinsTaxonomicLadder,
  type CousinsBranchNeighbor,
  type CousinsExploreBranch,
  type CousinsLadderRung,
} from "@/domain/cousinsTaxonomy";

type Props = {
  pair: CousinsPair;
  leftName: string;
  rightName: string;
};

export function CousinsFullTree({ pair, leftName, rightName }: Props) {
  const ladder = cousinsTaxonomicLadder(pair);
  const divergence = cousinsDivergenceRank(pair);
  const branches = cousinsExploreBranches(pair);
  const closeness = cousinsCloseness(pair);
  const [openRanks, setOpenRanks] = useState<Record<string, boolean>>({ [divergence]: true });
  const [inspectRank, setInspectRank] = useState(divergence);
  const [peekId, setPeekId] = useState<string | null>(null);

  const inspected = useMemo(
    () => ladder.find((rung) => rung.rank === inspectRank) ?? ladder[0],
    [inspectRank, ladder],
  );

  if (ladder.length === 0) return null;

  const toggleRank = (rank: string) => {
    setOpenRanks((current) => ({ ...current, [rank]: !current[rank] }));
    setInspectRank(rank as typeof inspectRank);
  };

  return (
    <div className="mt-2 min-w-0" data-testid="cousins-explore">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p data-testid="cousins-closeness" className="text-xs font-semibold tracking-[0.04em] text-[var(--accent-brass)]">
          {closeness.label}
        </p>
        <p className="text-[length:var(--text-2xs)] tracking-[0.08em] text-[var(--ink-muted)]">
          {leftName} · {rightName}
        </p>
      </div>

      <div className="lg:hidden" data-testid="cousins-full-tree" data-open="true">
        <ol className="cousins-spine relative ml-2 flex flex-col gap-1 border-l border-[rgba(125,206,160,0.35)] pl-3">
          {ladder.map((rung) => {
            const open = Boolean(openRanks[rung.rank]);
            const isDivergence = rung.rank === divergence;
            return (
              <li key={rung.rank} data-testid={`cousins-rung-${rung.rank.toLowerCase()}`} data-shared={rung.shared ? "true" : "false"}>
                <button
                  type="button"
                  data-testid={`cousins-rung-toggle-${rung.rank.toLowerCase()}`}
                  aria-expanded={open}
                  className={`flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left ${
                    isDivergence ? "bg-[rgba(229,179,92,0.1)]" : "bg-transparent"
                  }`}
                  onClick={() => toggleRank(rung.rank)}
                >
                  <span className="min-w-0">
                    <span className="block text-[length:var(--text-2xs)] font-semibold tracking-[0.1em] text-[var(--ink-muted)]">
                      {rung.rank.toUpperCase()}
                    </span>
                    <span className="block truncate text-sm text-[var(--ink-primary)]">
                      {rung.shared ? rung.left : `${rung.left} · ${rung.right}`}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 text-[length:var(--text-2xs)] font-semibold tracking-[0.06em] ${
                      rung.shared ? "text-[var(--accent-emerald)]" : "text-[var(--accent-brass)]"
                    }`}
                  >
                    {rung.shared ? "Shared" : isDivergence ? "Split" : "Branch"}
                  </span>
                </button>
                {open ? (
                  <RungDetail
                    rung={rung}
                    divergence={isDivergence}
                    sharedBranch={rung.shared ? branchForSharedRung(rung, branches.shared) : null}
                    leftBranch={!rung.shared ? branchForSplitRung(rung, branches.left) : null}
                    rightBranch={!rung.shared ? branchForSplitRung(rung, branches.right) : null}
                    onPeek={setPeekId}
                  />
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="hidden gap-3 lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(220px,0.8fr)]" data-testid="cousins-desktop-tree">
        <div className="overflow-x-hidden rounded-2xl border border-white/10 bg-[#0c1611] px-3 py-3">
          <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
            SHARED TRUNK → DIVERGENCE → TIPS
          </p>
          <div className="mt-3 flex items-stretch gap-1">
            {ladder.map((rung, index) => {
              const isDivergence = rung.rank === divergence;
              return (
                <button
                  key={rung.rank}
                  type="button"
                  data-testid={`cousins-desktop-node-${rung.rank.toLowerCase()}`}
                  aria-pressed={inspectRank === rung.rank}
                  className={`flex min-h-11 min-w-0 flex-1 cursor-pointer flex-col items-center rounded-xl border px-1 py-2 text-center ${
                    inspectRank === rung.rank
                      ? "border-[var(--accent-brass)] bg-[rgba(229,179,92,0.1)]"
                      : "border-white/10 bg-white/[0.03]"
                  }`}
                  onClick={() => setInspectRank(rung.rank)}
                  onMouseEnter={() => setInspectRank(rung.rank)}
                >
                  <span className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">{rung.rank}</span>
                  <span className="mt-1 line-clamp-2 text-[length:var(--text-2xs)] leading-tight text-[var(--ink-primary)]">
                    {rung.shared ? rung.left : "Split"}
                  </span>
                  {isDivergence ? <span className="mt-1 text-[length:var(--text-2xs)] text-[var(--accent-brass)]">Fork</span> : null}
                  {index < ladder.length - 1 ? <span className="sr-only">then</span> : null}
                </button>
              );
            })}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <p className="min-w-0 break-words font-medium text-[var(--ink-primary)]">{leftName}</p>
            <p className="min-w-0 break-words text-right font-medium text-[var(--ink-primary)]">{rightName}</p>
          </div>
        </div>
        {inspected ? (
          <aside
            data-testid="cousins-node-inspector"
            className="rounded-2xl border border-white/10 bg-[#0c1611] px-3 py-3"
          >
            <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.1em] text-[var(--ink-muted)]">
              NODE INSPECTOR
            </p>
            <h3 className="font-serif mt-1 text-lg text-[var(--ink-primary)]">{inspected.rank}</h3>
            <RungDetail
              rung={inspected}
              divergence={inspected.rank === divergence}
              sharedBranch={inspected.shared ? branchForSharedRung(inspected, branches.shared) : null}
              leftBranch={!inspected.shared ? branchForSplitRung(inspected, branches.left) : null}
              rightBranch={!inspected.shared ? branchForSplitRung(inspected, branches.right) : null}
              onPeek={setPeekId}
            />
          </aside>
        ) : null}
      </div>

      <CousinsBranchPeek speciesId={peekId} onClose={() => setPeekId(null)} />
    </div>
  );
}

function branchForSharedRung(rung: CousinsLadderRung, branch: CousinsExploreBranch | null): CousinsExploreBranch | null {
  if (!branch) return null;
  if (branch.rank === "Family" && rung.rank === "Family") return branch;
  if (branch.rank === "Order" && rung.rank === "Order") return branch;
  return null;
}

function branchForSplitRung(rung: CousinsLadderRung, branch: CousinsExploreBranch | null): CousinsExploreBranch | null {
  if (!branch) return null;
  return branch.rank === rung.rank ? branch : null;
}

function RungDetail({
  rung,
  divergence,
  sharedBranch,
  leftBranch,
  rightBranch,
  onPeek,
}: {
  rung: CousinsLadderRung;
  divergence: boolean;
  sharedBranch: CousinsExploreBranch | null;
  leftBranch: CousinsExploreBranch | null;
  rightBranch: CousinsExploreBranch | null;
  onPeek: (id: string) => void;
}) {
  return (
    <div className="mt-1 rounded-xl border border-white/10 bg-white/[0.03] px-2 py-2">
      <div className="flex items-start gap-2">
        <TaxonTraitDiagram taxon={rung.shared ? rung.left : rung.left} title={`${rung.left} trait`} />
        {!rung.shared ? <TaxonTraitDiagram taxon={rung.right} title={`${rung.right} trait`} /> : null}
        <div className="min-w-0 flex-1">
          <p
            className={`text-[length:var(--text-2xs)] font-semibold tracking-[0.06em] ${
              rung.shared ? "text-[var(--accent-emerald)]" : "text-[var(--accent-brass)]"
            }`}
          >
            {rung.shared ? "Shared trunk" : divergence ? "Lineages split" : "Separate branch"}
          </p>
          {rung.shared ? (
            <p className="mt-1 break-words text-sm font-medium text-[var(--ink-primary)]">{rung.left}</p>
          ) : (
            <div className="mt-1 grid grid-cols-2 gap-2">
              <p className="min-w-0 break-words text-sm font-medium text-[var(--ink-primary)]">{rung.left}</p>
              <p className="min-w-0 break-words text-right text-sm font-medium text-[var(--ink-primary)]">{rung.right}</p>
            </div>
          )}
        </div>
      </div>
      {rung.shared && rung.leftClue ? (
        <p className="mt-1 text-xs leading-snug text-[var(--ink-secondary)]">{rung.leftClue}</p>
      ) : null}
      {!rung.shared && (rung.leftClue || rung.rightClue) ? (
        <div className="mt-1 grid grid-cols-2 gap-2">
          <p className="min-w-0 text-xs leading-snug text-[var(--ink-secondary)]">{rung.leftClue}</p>
          <p className="min-w-0 text-right text-xs leading-snug text-[var(--ink-secondary)]">{rung.rightClue}</p>
        </div>
      ) : null}
      {sharedBranch ? <BranchChips branch={sharedBranch} align="start" onPeek={onPeek} /> : null}
      {leftBranch || rightBranch ? (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div className="min-w-0">{leftBranch ? <BranchChips branch={leftBranch} align="start" onPeek={onPeek} /> : null}</div>
          <div className="min-w-0">{rightBranch ? <BranchChips branch={rightBranch} align="end" onPeek={onPeek} /> : null}</div>
        </div>
      ) : null}
    </div>
  );
}

function BranchChips({
  branch,
  align,
  onPeek,
}: {
  branch: CousinsExploreBranch;
  align: "start" | "end";
  onPeek: (id: string) => void;
}) {
  return (
    <div className={`mt-2 min-w-0 ${align === "end" ? "text-right" : ""}`}>
      <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">ALSO ON THIS BRANCH</p>
      <div className={`mt-1 flex flex-wrap gap-1.5 ${align === "end" ? "justify-end" : ""}`}>
        {branch.neighbors.map((neighbor) => (
          <NeighborChip key={neighbor.id} neighbor={neighbor} onPeek={onPeek} />
        ))}
      </div>
    </div>
  );
}

function NeighborChip({ neighbor, onPeek }: { neighbor: CousinsBranchNeighbor; onPeek: (id: string) => void }) {
  return (
    <button
      type="button"
      data-testid={`cousins-branch-${neighbor.id}`}
      className="inline-flex min-h-11 max-w-full cursor-pointer items-center rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 text-xs font-medium text-[var(--ink-primary)]"
      onClick={() => onPeek(neighbor.id)}
    >
      <span className="break-words text-center leading-snug">{neighbor.commonName}</span>
    </button>
  );
}
