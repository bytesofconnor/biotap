"use client";

import { cousinsPairTaxonomy, cousinsTreeDescription } from "@/domain/cousinsTaxonomy";
import type { CousinsPair } from "@/domain/cousinsOrTwins";

type Props = {
  pair: CousinsPair;
  leftName: string;
  rightName: string;
  animate: boolean;
};

function splitName(name: string): [string, string | null] {
  const words = name.trim().split(/\s+/);
  if (name.length <= 16 || words.length === 1) return [name, null];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
}

function TreeName({ x, name }: { x: number; name: string }) {
  const [first, second] = splitName(name);
  if (!second) {
    return (
      <text x={x} y="18" textAnchor="middle" className="cousins-tree-name">
        {first}
      </text>
    );
  }
  return (
    <text x={x} textAnchor="middle" className="cousins-tree-name">
      <tspan x={x} y="14">
        {first}
      </tspan>
      <tspan x={x} y="30">
        {second}
      </tspan>
    </text>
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
      <svg viewBox={cousins ? "0 0 360 256" : "0 0 360 292"} className="mx-auto h-auto w-full" role="img" aria-hidden="true">
        <title>{description}</title>
        {animate ? <SplitTrace cousins={cousins} /> : null}
        {cousins ? (
          <CousinsTree taxonomy={taxonomy} leftName={leftName} rightName={rightName} />
        ) : (
          <TwinsTree taxonomy={taxonomy} leftName={leftName} rightName={rightName} />
        )}
      </svg>
      <figcaption className="sr-only">{description}</figcaption>
      <p className="mt-1 px-1 text-center text-xs leading-snug text-[var(--ink-muted)] md:text-sm">
        {cousins
          ? `${taxonomy.sharedRankLabel} · inherited look`
          : `Evolved independently · meet at ${taxonomy.deepSharedRank} ${taxonomy.deepSharedValue}`}
      </p>
    </figure>
  );
}

function SplitTrace({ cousins }: { cousins: boolean }) {
  const forkY = cousins ? 86 : 240;
  return (
    <g className="cousins-split-trace" data-testid="cousins-split-trace">
      <path d={`M180 248 V${forkY}`} className="cousins-split-path" />
      <circle cx="180" cy={forkY} r="11" className="cousins-split-ring" />
    </g>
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
  const startY = 86;
  const gap = rungs.length === 4 ? 40 : 48;

  return (
    <g>
      <TreeName x={78} name={leftName} />
      <TreeName x={282} name={rightName} />
      <text x="78" y="46" textAnchor="middle" className="cousins-tree-rank">
        {taxonomy.left.genus}
      </text>
      <text x="282" y="46" textAnchor="middle" className="cousins-tree-rank">
        {taxonomy.right.genus}
      </text>

      <path d="M78 54 V86 H180" className="cousins-branch cousins-branch-left cousins-branch-glow" />
      <path d="M282 54 V86 H180" className="cousins-branch cousins-branch-right cousins-branch-glow" />
      <circle cx="180" cy="86" r="7" className="cousins-node cousins-node-pulse" />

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
      <TreeName x={92} name={leftName} />
      <TreeName x={268} name={rightName} />

      <path d="M92 100 V208" className="cousins-branch cousins-branch-left" />
      <path d="M268 100 V208" className="cousins-branch cousins-branch-right" />
      <path d="M92 176 C 132 196, 228 196, 268 176" className="cousins-branch cousins-branch-lookalike" />
      <path d="M92 208 H180 V240" className="cousins-branch cousins-branch-deep cousins-branch-left" />
      <path d="M268 208 H180 V240" className="cousins-branch cousins-branch-deep cousins-branch-right" />

      <text x="92" y="50" textAnchor="middle" className="cousins-tree-rank">
        {taxonomy.left.genus}
      </text>
      <text x="268" y="50" textAnchor="middle" className="cousins-tree-rank">
        {taxonomy.right.genus}
      </text>
      <text x="92" y="68" textAnchor="middle" className="cousins-tree-rank">
        {taxonomy.left.family}
      </text>
      <text x="268" y="68" textAnchor="middle" className="cousins-tree-rank">
        {taxonomy.right.family}
      </text>
      <text x="92" y="86" textAnchor="middle" className="cousins-tree-rank">
        {taxonomy.left.order}
      </text>
      <text x="268" y="86" textAnchor="middle" className="cousins-tree-rank">
        {taxonomy.right.order}
      </text>

      <text x="180" textAnchor="middle" className="cousins-tree-converge">
        <tspan x="180" y="128">
          Evolved
        </tspan>
        <tspan x="180" y="146">
          independently
        </tspan>
      </text>

      <circle cx="180" cy="240" r="7" className="cousins-node cousins-node-pulse" />
      <text x="180" y="264" textAnchor="middle" className="cousins-tree-shared">
        {taxonomy.deepSharedRank} {taxonomy.deepSharedValue}
      </text>
    </g>
  );
}

