"use client";

import Link from "next/link";
import { AccessibleDialog } from "@/components/AccessibleDialog";
import { FieldGuideDiagram } from "@/components/art/BioTapIcons";

type Props = {
  open: boolean;
  onClose: () => void;
};

const CARDS = [
  {
    title: "Find the species",
    eyebrow: "RULE 1",
    body: "Read the clue, then drop a pin where the habitat fits. Latitude bands separate wet equatorial forests, dry belts near 30°, and cold country toward the poles.",
    art: <FieldGuideDiagram rule={1} className="mt-3 h-24 w-full lg:h-28" title="Latitude and climate bands" />,
  },
  {
    title: "Read Earth's clues",
    eyebrow: "RULE 2",
    body: "Mountains lift moist air and cast rain shadows. Cold currents, deep trenches, and long isolation explain why a species can live on one coast and not the next.",
    art: <FieldGuideDiagram rule={2} className="mt-3 h-24 w-full lg:h-28" title="Mountain chains and rain shadows" />,
  },
  {
    title: "Earn your rank",
    eyebrow: "RULE 3",
    body: "Each round scores distance and range. Finish the Daily 5 to unlock field stories, grow Atlas mastery, and raise your naturalist rank.",
    art: <FieldGuideDiagram rule={3} className="mt-3 h-24 w-full lg:h-28" title="Island endemism and Wallace's Line" />,
  },
];

export function FieldGuideModal({ open, onClose }: Props) {
  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      labelledBy="field-guide-title"
      describedBy="field-guide-desc"
      className="topo-card relative z-10 flex max-h-[min(90dvh,calc(100dvh-2rem))] w-[calc(100vw-2rem)] max-w-5xl flex-col overflow-y-auto rounded-[28px] p-4 sm:p-5"
    >
      <div className="sticky top-0 z-10 -mx-1 flex items-start justify-between gap-3 bg-[var(--surface-card)] px-1 pb-3">
        <div className="min-w-0">
          <p className="text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--accent-brass)]">FIELD GUIDE</p>
          <h2 id="field-guide-title" className="font-serif mt-1 text-2xl text-white sm:text-3xl">
            How to Read the Bare Planet
          </h2>
          <p id="field-guide-desc" className="mt-1 text-sm text-[var(--ink-secondary)]">
            Three rules that turn climate, relief, and isolation into a guess.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="btn-ghost inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-xl leading-none"
        >
          ×
        </button>
      </div>
      <ol className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {CARDS.map((card) => (
          <li key={card.title} className="rounded-2xl border border-[var(--border-subtle)] bg-black/20 p-4">
            <p className="text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--accent-emerald)]">{card.eyebrow}</p>
            <h3 className="font-serif mt-1 text-xl text-white">{card.title}</h3>
            {card.art}
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">{card.body}</p>
          </li>
        ))}
      </ol>
      <div className="sticky bottom-0 mt-4 flex justify-end bg-[var(--surface-card)] pt-3">
        <Link
          href="/play"
          className="btn-primary inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-5 py-2 text-sm"
        >
          Play Today&apos;s 5
        </Link>
      </div>
    </AccessibleDialog>
  );
}
