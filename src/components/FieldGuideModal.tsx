"use client";

import { AccessibleDialog } from "@/components/AccessibleDialog";

type Props = {
  open: boolean;
  onClose: () => void;
};

const TIPS = [
  {
    title: "Latitude & Climate Bands",
    body: "Equatorial rainforest belts stay warm and wet. Around 30° north and south, dry subtropical deserts take over. Farther poleward, boreal taiga gives way to Arctic tundra. Turn on Lat Lines (or press G) to see these bands on the globe.",
    art: (
      <svg viewBox="0 0 220 56" className="mt-3 h-14 w-full" aria-hidden>
        <rect x="0" y="8" width="220" height="40" rx="8" fill="#0b1612" />
        <rect x="8" y="16" width="204" height="8" rx="4" fill="#d7c07a" />
        <rect x="8" y="26" width="204" height="8" rx="4" fill="#4ad691" />
        <rect x="8" y="36" width="204" height="8" rx="4" fill="#7eb6d9" />
        <text x="14" y="23" fill="#1a1408" fontSize="7">
          30° DESERT
        </text>
        <text x="14" y="33" fill="#082016" fontSize="7">
          EQUATOR RAINFOREST
        </text>
        <text x="14" y="43" fill="#082016" fontSize="7">
          TAIGA / TUNDRA
        </text>
      </svg>
    ),
  },
  {
    title: "Mountain Chains & Rain Shadows",
    body: "The Andes, Himalayas, and Rockies lift moist air into alpine refugia. On the leeward side, rain shadows open arid basins where desert specialists persist.",
    art: (
      <svg viewBox="0 0 220 56" className="mt-3 h-14 w-full" aria-hidden>
        <rect x="0" y="8" width="220" height="40" rx="8" fill="#0b1612" />
        <path d="M18 40 L70 18 L110 40 Z" fill="#4ad691" opacity="0.85" />
        <path d="M110 40 L148 22 L202 40 Z" fill="#c4a46a" opacity="0.9" />
        <path d="M28 22 C48 10, 70 12, 86 22" fill="none" stroke="#7eb6d9" strokeWidth="2" />
        <text x="22" y="50" fill="#9aaba3" fontSize="7">
          WINDWARD
        </text>
        <text x="150" y="50" fill="#9aaba3" fontSize="7">
          LEEWARD BASIN
        </text>
      </svg>
    ),
  },
  {
    title: "Island Endemism & Wallace's Line",
    body: "Madagascar, the Galápagos, New Zealand, and Wallacea sit behind deep-water trenches. Those barriers keep evolutionary lineages apart even when islands look close on the globe.",
    art: (
      <svg viewBox="0 0 220 56" className="mt-3 h-14 w-full" aria-hidden>
        <rect x="0" y="8" width="220" height="40" rx="8" fill="#0b1612" />
        <ellipse cx="58" cy="28" rx="28" ry="12" fill="#4ad691" />
        <ellipse cx="162" cy="28" rx="28" ry="12" fill="#e6a84c" />
        <path d="M104 14 V42" stroke="#7eb6d9" strokeWidth="2" strokeDasharray="3 3" />
        <text x="40" y="31" fill="#082016" fontSize="7">
          ASIA
        </text>
        <text x="142" y="31" fill="#1a1408" fontSize="7">
          WALLACEA
        </text>
      </svg>
    ),
  },
];

export function FieldGuideModal({ open, onClose }: Props) {
  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      labelledBy="field-guide-title"
      describedBy="field-guide-desc"
      className="topo-card relative z-10 w-full max-w-2xl rounded-[28px] p-5 md:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--accent-brass)]">FIELD GUIDE</p>
          <h2 id="field-guide-title" className="font-serif mt-1 text-3xl text-white">
            How to Read the Bare Planet
          </h2>
          <p id="field-guide-desc" className="mt-1 text-sm text-[var(--ink-secondary)]">
            Three rules that turn climate, relief, and isolation into a guess.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="btn-ghost inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 text-sm"
        >
          Close
        </button>
      </div>
      <ol className="mt-5 space-y-3">
        {TIPS.map((tip, index) => (
          <li key={tip.title} className="rounded-2xl border border-[var(--border-subtle)] bg-black/20 p-4">
            <p className="text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--accent-emerald)]">RULE {index + 1}</p>
            <h3 className="font-serif mt-1 text-xl text-white">{tip.title}</h3>
            {tip.art}
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">{tip.body}</p>
          </li>
        ))}
      </ol>
    </AccessibleDialog>
  );
}
