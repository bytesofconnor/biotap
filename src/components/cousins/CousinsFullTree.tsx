"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { CousinsPair } from "@/domain/cousinsOrTwins";
import {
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
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const ladder = cousinsTaxonomicLadder(pair);
  const divergence = cousinsDivergenceRank(pair);
  const branches = cousinsExploreBranches(pair);
  if (ladder.length === 0) return null;

  return (
    <div className="mt-2 min-w-0" data-testid="cousins-explore">
      <button
        type="button"
        data-testid="cousins-explore-tree"
        aria-expanded={open}
        aria-controls={panelId}
        className="inline-flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/[0.04] px-3 py-2 text-left text-sm font-semibold text-[var(--ink-primary)]"
        onClick={() => setOpen((value) => !value)}
      >
        <span>{open ? "Hide full tree" : "Explore full tree"}</span>
        <span aria-hidden="true" className={`text-[var(--accent-brass)] transition-transform ${open ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>
      <div
        id={panelId}
        className={`cousins-full-tree-panel ${open ? "is-open" : ""}`}
        data-testid="cousins-full-tree"
        aria-hidden={!open}
        inert={!open}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="mt-2 overflow-x-hidden rounded-2xl border border-white/10 bg-[#0c1611] px-2 py-3">
            <p className="break-words px-1 text-[length:var(--text-2xs)] font-semibold leading-snug tracking-[0.08em] text-[var(--accent-brass)]">
              PHYLUM → CLASS → ORDER → FAMILY → GENUS → SPECIES
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 px-1 text-xs">
              <p className="min-w-0 break-words font-medium text-[var(--ink-primary)]">{leftName}</p>
              <p className="min-w-0 break-words text-right font-medium text-[var(--ink-primary)]">{rightName}</p>
            </div>
            <ol className="mt-2 flex flex-col gap-2">
              {ladder.map((rung) => (
                <LadderRung
                  key={rung.rank}
                  rung={rung}
                  divergence={rung.rank === divergence}
                  sharedBranch={rung.shared ? branchForSharedRung(rung, branches.shared) : null}
                  leftBranch={!rung.shared ? branchForSplitRung(rung, branches.left) : null}
                  rightBranch={!rung.shared ? branchForSplitRung(rung, branches.right) : null}
                />
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

function branchForSharedRung(
  rung: CousinsLadderRung,
  branch: CousinsExploreBranch | null,
): CousinsExploreBranch | null {
  if (!branch) return null;
  if (branch.rank === "Family" && rung.rank === "Family") return branch;
  if (branch.rank === "Order" && rung.rank === "Order") return branch;
  return null;
}

function branchForSplitRung(
  rung: CousinsLadderRung,
  branch: CousinsExploreBranch | null,
): CousinsExploreBranch | null {
  if (!branch) return null;
  return branch.rank === rung.rank ? branch : null;
}

function LadderRung({
  rung,
  divergence,
  sharedBranch,
  leftBranch,
  rightBranch,
}: {
  rung: CousinsLadderRung;
  divergence: boolean;
  sharedBranch: CousinsExploreBranch | null;
  leftBranch: CousinsExploreBranch | null;
  rightBranch: CousinsExploreBranch | null;
}) {
  return (
    <li
      data-testid={`cousins-rung-${rung.rank.toLowerCase()}`}
      data-shared={rung.shared ? "true" : "false"}
      className={`min-w-0 rounded-xl border px-2 py-2 ${
        rung.shared
          ? "border-[rgba(76,214,138,0.35)] bg-[rgba(76,214,138,0.08)]"
          : divergence
            ? "border-[rgba(229,179,92,0.45)] bg-[rgba(229,179,92,0.08)]"
            : "border-white/10 bg-white/[0.03]"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.1em] text-[var(--ink-muted)]">
          {rung.rank.toUpperCase()}
        </p>
        <p
          className={`text-[length:var(--text-2xs)] font-semibold tracking-[0.06em] ${
            rung.shared ? "text-[var(--accent-emerald)]" : "text-[var(--accent-brass)]"
          }`}
        >
          {rung.shared ? "Shared trunk" : divergence ? "Lineages split" : "Separate branch"}
        </p>
      </div>
      {rung.shared ? (
        <p className="mt-1 break-words text-sm font-medium text-[var(--ink-primary)]">{rung.left}</p>
      ) : (
        <div className="mt-1 grid grid-cols-2 gap-2">
          <p className="min-w-0 break-words text-sm font-medium text-[var(--ink-primary)]">{rung.left}</p>
          <p className="min-w-0 break-words text-right text-sm font-medium text-[var(--ink-primary)]">{rung.right}</p>
        </div>
      )}
      {rung.shared && rung.leftClue ? (
        <p className="mt-1 text-xs leading-snug text-[var(--ink-secondary)]">{rung.leftClue}</p>
      ) : null}
      {!rung.shared && (rung.leftClue || rung.rightClue) ? (
        <div className="mt-1 grid grid-cols-2 gap-2">
          <p className="min-w-0 text-xs leading-snug text-[var(--ink-secondary)]">{rung.leftClue}</p>
          <p className="min-w-0 text-right text-xs leading-snug text-[var(--ink-secondary)]">{rung.rightClue}</p>
        </div>
      ) : null}
      {sharedBranch ? <BranchChips branch={sharedBranch} align="start" /> : null}
      {leftBranch || rightBranch ? (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div className="min-w-0">{leftBranch ? <BranchChips branch={leftBranch} align="start" /> : null}</div>
          <div className="min-w-0">{rightBranch ? <BranchChips branch={rightBranch} align="end" /> : null}</div>
        </div>
      ) : null}
    </li>
  );
}

function BranchChips({ branch, align }: { branch: CousinsExploreBranch; align: "start" | "end" }) {
  return (
    <div className={`mt-2 min-w-0 ${align === "end" ? "text-right" : ""}`}>
      <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">
        ALSO ON THIS BRANCH
      </p>
      <div className={`mt-1 flex flex-wrap gap-1.5 ${align === "end" ? "justify-end" : ""}`}>
        {branch.neighbors.map((neighbor) => (
          <NeighborChip key={neighbor.id} neighbor={neighbor} />
        ))}
      </div>
    </div>
  );
}

function NeighborChip({ neighbor }: { neighbor: CousinsBranchNeighbor }) {
  return (
    <Link
      href={neighbor.href}
      data-testid={`cousins-branch-${neighbor.id}`}
      className="inline-flex min-h-11 max-w-full cursor-pointer items-center rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 text-xs font-medium text-[var(--ink-primary)]"
    >
      <span className="break-words text-center leading-snug">{neighbor.commonName}</span>
    </Link>
  );
}
