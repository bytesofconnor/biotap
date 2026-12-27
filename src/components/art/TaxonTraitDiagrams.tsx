"use client";

import type { ReactNode } from "react";

export type TaxonTraitId =
  | "Chordata"
  | "Mammalia"
  | "Aves"
  | "Reptilia"
  | "Amphibia"
  | "Actinopterygii"
  | "Chondrichthyes"
  | "Arthropoda"
  | "Mollusca"
  | "Carnivora"
  | "Artiodactyla"
  | "Primates"
  | "Cetacea"
  | "Chiroptera"
  | "Rodentia"
  | "Canidae"
  | "Felidae"
  | "Camelidae"
  | "Ursidae"
  | "Lineage";

const TRAIT_IDS = new Set<string>([
  "Chordata",
  "Mammalia",
  "Aves",
  "Reptilia",
  "Amphibia",
  "Actinopterygii",
  "Chondrichthyes",
  "Arthropoda",
  "Mollusca",
  "Carnivora",
  "Artiodactyla",
  "Primates",
  "Cetacea",
  "Chiroptera",
  "Rodentia",
  "Canidae",
  "Felidae",
  "Camelidae",
  "Ursidae",
]);

export function taxonTraitIdFor(value: string | null | undefined): TaxonTraitId {
  if (!value) return "Lineage";
  if (TRAIT_IDS.has(value)) return value as TaxonTraitId;
  if (value === "Vertebrata") return "Chordata";
  return "Lineage";
}

type Props = {
  taxon: string;
  title?: string;
  className?: string;
};

export function TaxonTraitDiagram({ taxon, title, className }: Props) {
  const id = taxonTraitIdFor(taxon);
  const label = title ?? `${taxon} trait`;
  return (
    <svg
      viewBox="0 0 48 48"
      width="48"
      height="48"
      fill="none"
      role="img"
      aria-label={label}
      data-testid={`taxon-trait-${id.toLowerCase()}`}
      className={className}
    >
      <title>{label}</title>
      <rect x="1.5" y="1.5" width="45" height="45" rx="10" stroke="#e6a84c" strokeOpacity="0.35" />
      {diagram(id)}
    </svg>
  );
}

function ink(children: ReactNode) {
  return (
    <g stroke="#e6a84c" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none">
      {children}
    </g>
  );
}

function diagram(id: TaxonTraitId) {
  switch (id) {
    case "Chordata":
      return ink(
        <>
          <path d="M10 30c6-10 22-10 28 0" stroke="#7dcea0" />
          <path d="M12 24h24" />
          <path d="M14 24v8M20 24v8M26 24v8M32 24v8" stroke="#7dcea0" />
        </>,
      );
    case "Mammalia":
      return ink(
        <>
          <circle cx="24" cy="20" r="7" />
          <path d="M18 18c-3-5-1-8 2-8M30 18c3-5 1-8-2-8" />
          <path d="M20 27c1.5 4 6.5 4 8 0" stroke="#7dcea0" />
          <path d="M17 34h14" />
        </>,
      );
    case "Aves":
      return ink(
        <>
          <path d="M14 30c6-12 16-14 22-8-6 2-10 6-12 12" />
          <path d="M24 16v16" stroke="#7dcea0" />
          <path d="M24 20h6M24 24h5M24 28h4" />
        </>,
      );
    case "Reptilia":
      return ink(
        <>
          <path d="M12 28c4-10 20-12 26-4-6 2-10 6-12 10" />
          <path d="M18 24h4M24 23h4M30 24h3" stroke="#7dcea0" />
        </>,
      );
    case "Amphibia":
      return ink(
        <>
          <ellipse cx="24" cy="24" rx="9" ry="7" />
          <path d="M16 22 11 17M32 22l5-5M17 29l-4 6M31 29l4 6" />
          <circle cx="20" cy="22" r="1" fill="#7dcea0" stroke="none" />
          <circle cx="28" cy="22" r="1" fill="#7dcea0" stroke="none" />
        </>,
      );
    case "Actinopterygii":
      return ink(
        <>
          <path d="M10 24c6-8 16-10 24-4 2 4 2 8 0 10-8 4-18 2-24-6Z" />
          <path d="M34 24h6l-3-5M37 24l-3 5" />
          <path d="M20 20v8M24 19v10" stroke="#7dcea0" />
        </>,
      );
    case "Chondrichthyes":
      return ink(
        <>
          <path d="M9 26c7-9 18-11 27-5l5-3-2 6 2 6-5-3c-9 6-20 4-27-1Z" />
          <path d="M22 18c1 4 1 8 0 12" stroke="#7dcea0" />
        </>,
      );
    case "Arthropoda":
      return ink(
        <>
          <ellipse cx="24" cy="25" rx="7" ry="9" />
          <path d="M17 20 11 15M31 20l6-5M16 26H10M32 26h6M18 32l-5 5M30 32l5 5" />
        </>,
      );
    case "Mollusca":
      return ink(
        <>
          <path d="M14 30c0-10 6-16 12-16 8 0 12 8 10 16-6 2-16 2-22 0Z" />
          <path d="M20 28c2-6 8-8 12-4" stroke="#7dcea0" />
        </>,
      );
    case "Carnivora":
      return ink(
        <>
          <path d="M14 30c2-10 8-16 16-14 4 6 4 12-2 16H16c-2-1-3-2-2-2Z" />
          <path d="M22 22l4 8 4-8" stroke="#7dcea0" />
        </>,
      );
    case "Artiodactyla":
      return ink(
        <>
          <path d="M18 14v12c0 6 2 10 6 10s6-4 6-10V14" />
          <path d="M24 16v20" stroke="#7dcea0" />
          <path d="M16 34h16" />
        </>,
      );
    case "Primates":
      return ink(
        <>
          <circle cx="18" cy="20" r="3.2" />
          <circle cx="30" cy="20" r="3.2" />
          <path d="M16 32c2-6 14-6 16 0" />
          <path d="M24 28v8M24 36c-3 0-5-2-5-4" stroke="#7dcea0" />
        </>,
      );
    case "Cetacea":
      return ink(
        <>
          <path d="M8 26c8-8 22-8 30 0-4 6-12 8-20 6-4-1-8-3-10-6Z" />
          <path d="M34 22c3-4 6-5 8-4" />
          <path d="M18 24h8" stroke="#7dcea0" />
        </>,
      );
    case "Chiroptera":
      return ink(
        <>
          <path d="M24 18v12" />
          <path d="M24 22c-8-2-12 4-14 10 6-2 10-2 14 0 4-2 8-2 14 0-2-6-6-12-14-10Z" />
          <path d="M20 16c1-3 7-3 8 0" stroke="#7dcea0" />
        </>,
      );
    case "Rodentia":
      return ink(
        <>
          <circle cx="24" cy="22" r="8" />
          <path d="M20 28v6M28 28v6" stroke="#7dcea0" />
          <path d="M21 30h6" />
          <path d="M16 18c-3-2-4-5-2-7M32 18c3-2 4-5 2-7" />
        </>,
      );
    case "Canidae":
      return ink(
        <>
          <path d="M14 28c2-8 8-12 14-10 6 2 8 8 6 12H16c-2-1-3-2-2-2Z" />
          <path d="M18 18 15 12M30 17l4-6" />
          <path d="M22 26h6" stroke="#7dcea0" />
        </>,
      );
    case "Felidae":
      return ink(
        <>
          <circle cx="24" cy="24" r="9" />
          <path d="M17 17 14 11M31 17l3-6" />
          <path d="M20 24h.1M28 24h.1" stroke="#7dcea0" strokeWidth="2.4" />
          <path d="M21 29c2 2 4 2 6 0" />
        </>,
      );
    case "Camelidae":
      return ink(
        <>
          <path d="M12 30c2-4 4-6 6-6 1-6 5-8 8-4 2-5 7-5 8 0 3 1 5 4 4 8H14" />
          <path d="M20 30v6M30 30v6" stroke="#7dcea0" />
        </>,
      );
    case "Ursidae":
      return ink(
        <>
          <circle cx="24" cy="25" r="9" />
          <circle cx="16" cy="16" r="3.2" />
          <circle cx="32" cy="16" r="3.2" />
          <path d="M20 27c1.5 2 6.5 2 8 0" stroke="#7dcea0" />
        </>,
      );
    default:
      return ink(
        <>
          <path d="M24 36V16" stroke="#7dcea0" />
          <path d="M24 22c-6 0-10-4-10-8M24 26c6 0 10-4 10-8" />
          <circle cx="24" cy="16" r="2.2" />
        </>,
      );
  }
}
