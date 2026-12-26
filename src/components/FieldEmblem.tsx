"use client";

import type { FieldAccent } from "@/domain/groups";

const ACCENT_HEX: Record<FieldAccent, string> = {
  brass: "#E5B35C",
  emerald: "#4CD68A",
  clay: "#D08A5A",
  dusk: "#8FB4D4",
  moss: "#A3B56B",
  ivory: "#F0E6D2",
};

export function accentHex(color: string | null | undefined): string {
  if (color && color in ACCENT_HEX) return ACCENT_HEX[color as FieldAccent];
  return ACCENT_HEX.brass;
}

export function FieldEmblem({
  emblem = "compass",
  color = "brass",
  size = 56,
  title,
}: {
  emblem?: string | null;
  color?: string | null;
  size?: number;
  title?: string;
}) {
  const ink = accentHex(color);
  const label = title ?? `${emblem ?? "compass"} field emblem`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={label}
      className="shrink-0"
    >
      <circle cx="32" cy="32" r="30" fill="#0C1611" stroke={ink} strokeWidth="2.4" />
      <circle cx="32" cy="32" r="24.5" fill="none" stroke={ink} strokeOpacity="0.35" strokeWidth="1.2" />
      <EmblemMark emblem={emblem ?? "compass"} ink={ink} />
    </svg>
  );
}

function EmblemMark({ emblem, ink }: { emblem: string; ink: string }) {
  switch (emblem) {
    case "owl":
      return (
        <g fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 28c0-8 5-14 12-14s12 6 12 14v8c0 7-5 12-12 12s-12-5-12-12z" />
          <circle cx="26.5" cy="30" r="2.2" fill={ink} />
          <circle cx="37.5" cy="30" r="2.2" fill={ink} />
          <path d="M32 33.5 29.5 38h5z" fill={ink} stroke="none" />
          <path d="M22 22 18 16M42 22l4-6" />
        </g>
      );
    case "fox":
      return (
        <g fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 40c2-10 8-16 14-16s12 6 14 16" />
          <path d="M20 28 16 16l10 8M44 28l4-12-10 8" />
          <circle cx="27" cy="34" r="1.6" fill={ink} />
          <circle cx="37" cy="34" r="1.6" fill={ink} />
          <path d="M32 37v4" />
        </g>
      );
    case "whale":
      return (
        <g fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 36c6-10 16-14 26-12 6 1 10 5 12 10-6 6-16 9-26 7-6-1-10-3-12-5z" />
          <path d="M46 28c4-6 8-7 10-6-2 4-2 7 0 10" />
          <circle cx="24" cy="34" r="1.5" fill={ink} />
        </g>
      );
    case "fern":
      return (
        <g fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round">
          <path d="M32 48V18" />
          <path d="M32 24c-8 0-12 4-14 8M32 24c8 0 12 4 14 8M32 32c-7 1-11 4-13 8M32 32c7 1 11 4 13 8M32 40c-5 1-8 3-10 6M32 40c5 1 8 3 10 6" />
        </g>
      );
    case "moth":
      return (
        <g fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 22v22" />
          <path d="M32 28c-10-8-18-4-18 4s8 10 18 4M32 28c10-8 18-4 18 4s-8 10-18 4" />
          <path d="M28 20c-2-4-6-5-8-4M36 20c2-4 6-5 8-4" />
        </g>
      );
    case "heron":
      return (
        <g fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 46c2-10 6-16 12-20 2 6 2 12 0 20" />
          <path d="M34 26c6-2 12 0 16 4" />
          <path d="M40 22c2-6 6-8 10-8" />
          <circle cx="47" cy="15" r="1.4" fill={ink} />
        </g>
      );
    case "beetle":
      return (
        <g fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="32" cy="34" rx="10" ry="13" />
          <path d="M32 21v26M22 30h-6M42 30h6M22 40h-6M42 40h6M26 20l-4-5M38 20l4-5" />
        </g>
      );
    default:
      return (
        <g fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="32" cy="32" r="12" />
          <path d="M32 16v6M32 42v6M16 32h6M42 32h6" />
          <path d="M32 32 38 24l-2 10z" fill={ink} stroke="none" />
        </g>
      );
  }
}
