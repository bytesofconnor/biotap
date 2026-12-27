"use client";

import { cousinsPairTaxonomy, cousinsTreeDescription } from "@/domain/cousinsTaxonomy";
import type { CousinsPair } from "@/domain/cousinsOrTwins";

type Props = {
  pair: CousinsPair;
  leftName: string;
  rightName: string;
  animate: boolean;
};

function shortName(name: string): string {
  return (
    name
      .replace(/^(Wild |Southern |Atlantic |Wandering |Giant |Scarlet |Bengal |African |Greater |Keel-billed |Pygmy |Saltwater |Leatherback )/i, "")
      .trim() || name
  );
}

export function CousinsCladogram({ pair, leftName, rightName, animate }: Props) {
  const taxonomy = cousinsPairTaxonomy(pair);
  if (!taxonomy) return null;
  const cousins = pair.answer === "cousins";
  const description = cousinsTreeDescription(pair);
  const motion = animate ? "cousins-cladogram is-animated" : "cousins-cladogram";

  return (
    <figure
      data-testid="cousins-cladogram"
      className={`${motion} mt-3 overflow-hidden rounded-2xl border border-white/10 bg-[#0c1611] px-2 py-3`}
      aria-label={description}
    >
      <svg viewBox="0 0 360 248" className="mx-auto h-auto w-full" role="img" aria-hidden="true">
        <title>{description}</title>
        {cousins ? (
          <CousinsTree taxonomy={taxonomy} leftName={leftName} rightName={rightName} />
        ) : (
          <TwinsTree taxonomy={taxonomy} leftName={leftName} rightName={rightName} />
        )}
      </svg>
      <figcaption className="sr-only">{description}</figcaption>
      <p className="mt-1 px-1 text-center text-[11px] leading-snug text-[var(--ink-muted)]">
        {cousins
          ? `${taxonomy.sharedRankLabel} · inherited look`
          : `Evolved independently · meet at ${taxonomy.deepSharedRank} ${taxonomy.deepSharedValue}`}
      </p>
    </figure>
  );
}

function CousinsTree({
  taxonomy,
  leftName,
  rightName,
}: {
  taxonomy: NonNullable<ReturnType<typeof cousinsPairTaxonomy>>;
  leftName: string;
  rightName: string;
}) {
  const rungs =
    taxonomy.sharedRank === "Genus"
      ? [
          taxonomy.sharedRankLabel,
          `Shared Family · ${taxonomy.left.family}`,
          taxonomy.left.order === taxonomy.right.order
            ? `Shared Order · ${taxonomy.left.order}`
            : `${taxonomy.left.order} · ${taxonomy.right.order}`,
          `Class ${taxonomy.left.className}`,
        ]
      : [
          taxonomy.sharedRankLabel,
          taxonomy.left.order === taxonomy.right.order
            ? `Shared Order · ${taxonomy.left.order}`
            : `${taxonomy.left.order} · ${taxonomy.right.order}`,
          `Class ${taxonomy.left.className}`,
        ];
  const startY = 78;
  const gap = rungs.length === 4 ? 42 : 50;

  return (
    <g>
      <text x="78" y="18" textAnchor="middle" className="cousins-tree-name">
        {shortName(leftName)}
      </text>
      <text x="282" y="18" textAnchor="middle" className="cousins-tree-name">
        {shortName(rightName)}
      </text>
      <text x="78" y="32" textAnchor="middle" className="cousins-tree-rank">
        {taxonomy.left.genus}
      </text>
      <text x="282" y="32" textAnchor="middle" className="cousins-tree-rank">
        {taxonomy.right.genus}
      </text>

      <path d="M78 40 V78 H180" className="cousins-branch cousins-branch-left cousins-branch-glow" />
      <path d="M282 40 V78 H180" className="cousins-branch cousins-branch-right cousins-branch-glow" />
      <circle cx="180" cy="78" r="7" className="cousins-node cousins-node-pulse" />

      {rungs.map((label, index) => {
        const y = startY + index * gap;
        const nextY = startY + (index + 1) * gap;
        return (
          <g key={label}>
            {index < rungs.length - 1 ? (
              <path
                d={`M180 ${y + 24} V${nextY - 8}`}
                className={`cousins-branch cousins-branch-shared cousins-rung cousins-rung-${index + 1}`}
              />
            ) : null}
            <circle cx="180" cy={y} r={index === 0 ? 7 : 4.5} className="cousins-node cousins-node-lit" />
            <text x="180" y={y + 18} textAnchor="middle" className="cousins-tree-shared">
              {label}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function TwinsTree({
  taxonomy,
  leftName,
  rightName,
}: {
  taxonomy: NonNullable<ReturnType<typeof cousinsPairTaxonomy>>;
  leftName: string;
  rightName: string;
}) {
  return (
    <g>
      <text x="128" y="18" textAnchor="middle" className="cousins-tree-name">
        {shortName(leftName)}
      </text>
      <text x="232" y="18" textAnchor="middle" className="cousins-tree-name">
        {shortName(rightName)}
      </text>

      <path d="M128 34 V176" className="cousins-branch cousins-branch-left" />
      <path d="M232 34 V176" className="cousins-branch cousins-branch-right" />
      <path d="M128 108 C 156 92, 204 92, 232 108" className="cousins-branch cousins-branch-lookalike" />
      <path d="M128 176 H180 V206" className="cousins-branch cousins-branch-deep cousins-branch-left" />
      <path d="M232 176 H180 V206" className="cousins-branch cousins-branch-deep cousins-branch-right" />

      <text x="8" y="50" className="cousins-tree-rank">
        {taxonomy.left.genus}
      </text>
      <text x="352" y="50" textAnchor="end" className="cousins-tree-rank">
        {taxonomy.right.genus}
      </text>
      <text x="8" y="74" className="cousins-tree-rank">
        {taxonomy.left.family}
      </text>
      <text x="352" y="74" textAnchor="end" className="cousins-tree-rank">
        {taxonomy.right.family}
      </text>
      <text x="8" y="142" className="cousins-tree-rank">
        {taxonomy.left.order}
      </text>
      <text x="352" y="142" textAnchor="end" className="cousins-tree-rank">
        {taxonomy.right.order}
      </text>

      <text x="180" y="100" textAnchor="middle" className="cousins-tree-converge">
        Evolved independently
      </text>

      <circle cx="180" cy="206" r="7" className="cousins-node cousins-node-pulse" />
      <text x="180" y="226" textAnchor="middle" className="cousins-tree-shared">
        {taxonomy.deepSharedRank} {taxonomy.deepSharedValue}
      </text>
    </g>
  );
}

