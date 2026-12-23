/** Bespoke inline natural-history SVG emblems for Learning Paths — never emoji. */

import type { ComponentType } from "react";
import type { PathSlug } from "@/content/learningPaths";

type EmblemProps = {
  className?: string;
  title?: string;
};

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function EmblemBelts({ className, title = "Climate belts" }: EmblemProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <circle cx="24" cy="24" r="16" {...base} />
      <path d="M8 18h32M8 24h32M8 30h32" {...base} opacity={0.7} />
      <path d="M18 10c4 4 8 4 12 0M18 38c4-4 8-4 12 0" {...base} />
    </svg>
  );
}

export function EmblemContinents({ className, title = "Continental casts" }: EmblemProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <path d="M10 28c2-8 8-12 14-10 4 1 6 5 10 4 4-1 6 4 4 9-3 6-12 8-18 6-5-2-8-5-10-9z" {...base} />
      <path d="M30 14c3-2 7-1 9 2 2 4 0 8-3 9" {...base} />
    </svg>
  );
}

export function EmblemIslands({ className, title = "Islands" }: EmblemProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <path d="M6 30c6 4 12 4 18 0s12-4 18 0" {...base} />
      <path d="M14 28c1-6 4-10 8-10s5 5 4 10" {...base} />
      <circle cx="34" cy="24" r="3" {...base} />
      <circle cx="12" cy="22" r="2" {...base} />
    </svg>
  );
}

export function EmblemWallace({ className, title = "Wallace's Line" }: EmblemProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <path d="M8 14c4 2 6 8 6 12s-1 10-4 14" {...base} />
      <path d="M40 12c-5 3-8 9-8 14s2 11 6 14" {...base} />
      <path d="M22 8v32" {...base} strokeDasharray="3 3" />
    </svg>
  );
}

export function EmblemGondwana({ className, title = "Gondwana" }: EmblemProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <path d="M24 8c8 2 14 10 12 18-2 8-10 14-18 12S6 28 8 20 16 6 24 8z" {...base} />
      <path d="M18 22c2 4 6 6 10 4M16 30c6 2 12 1 16-2" {...base} />
    </svg>
  );
}

export function EmblemRainShadow({ className, title = "Rain shadow" }: EmblemProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <path d="M6 34L22 12l10 14 10 8" {...base} />
      <path d="M8 18c2 0 3 2 2 4M14 14c2 0 3 2 2 4" {...base} />
      <path d="M30 28h12M30 32h10" {...base} opacity={0.55} />
    </svg>
  );
}

export function EmblemSkyIsland({ className, title = "Sky islands" }: EmblemProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <path d="M8 36L18 16l8 12 6-10 8 18H8z" {...base} />
      <circle cx="24" cy="12" r="3" {...base} />
      <path d="M10 38h28" {...base} />
    </svg>
  );
}

export function EmblemColdCurrent({ className, title = "Cold currents" }: EmblemProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <path d="M8 16c8 4 8 12 0 16M18 14c8 4 8 14 0 18M28 12c8 5 8 16 0 20" {...base} />
      <path d="M36 20c4 2 4 6 0 8" {...base} />
    </svg>
  );
}

export function EmblemConvergence({ className, title = "Convergence" }: EmblemProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <circle cx="16" cy="24" r="8" {...base} />
      <circle cx="32" cy="24" r="8" {...base} />
      <path d="M16 24h16M20 18l4 6-4 6M28 18l-4 6 4 6" {...base} />
    </svg>
  );
}

export function EmblemRefuge({ className, title = "Refuges" }: EmblemProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <rect x="12" y="14" width="24" height="22" rx="3" {...base} />
      <path d="M18 20h12M18 26h8M18 32h10" {...base} />
      <circle cx="34" cy="16" r="2" {...base} />
    </svg>
  );
}

export function EmblemSeal({ className, title = "Field certification" }: EmblemProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <circle cx="24" cy="22" r="12" {...base} />
      <path d="M18 34l6 6 6-6M24 14v8M20 20h8" {...base} />
    </svg>
  );
}

export function EmblemTrail({ className, title = "Learning path" }: EmblemProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <path d="M10 34c6-2 8-8 8-12s2-10 8-12 8 4 8 8-2 10 4 14" {...base} />
      <circle cx="18" cy="22" r="2.5" {...base} />
      <circle cx="26" cy="12" r="2.5" {...base} />
      <circle cx="38" cy="32" r="2.5" {...base} />
    </svg>
  );
}

const BY_SLUG: Record<PathSlug, ComponentType<EmblemProps>> = {
  "reading-the-planets-belts": EmblemBelts,
  "continents-keep-different-casts": EmblemContinents,
  "islands-life-cut-off-by-sea": EmblemIslands,
  "wallaces-line": EmblemWallace,
  "gondwanas-leftover-lands": EmblemGondwana,
  "rain-shadows": EmblemRainShadow,
  "sky-islands-mountain-ladder": EmblemSkyIsland,
  "cold-currents-fog-deserts": EmblemColdCurrent,
  convergence: EmblemConvergence,
  "micro-endemics-refuges": EmblemRefuge,
};

export function PathEmblem({ slug, className }: { slug: PathSlug; className?: string }) {
  const Icon = BY_SLUG[slug] ?? EmblemTrail;
  return <Icon className={className ?? "h-10 w-10 text-[var(--accent-brass)]"} />;
}
