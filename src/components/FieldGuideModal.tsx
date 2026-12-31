"use client";

import Link from "next/link";
import { AccessibleDialog } from "@/components/AccessibleDialog";
import { FieldGuideDiagram } from "@/components/art/BioTapIcons";
import { ModalCloseButton } from "@/components/ModalCloseButton";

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
      mobileFullscreen
      className="topo-card relative z-10 flex h-[100dvh] w-full max-w-none flex-col overflow-hidden rounded-none md:h-auto md:max-h-[min(90dvh,calc(100dvh-3rem))] md:w-[min(64rem,calc(100vw-3rem))] md:max-w-5xl md:rounded-[var(--radius-card)]"
    >
      <header
        data-testid="field-guide-header"
        className="flex shrink-0 items-center justify-between gap-3 border-b border-white/12 bg-[var(--surface-card)] px-4 pb-2 pt-[max(8px,env(safe-area-inset-top))] md:px-5 md:pt-4"
      >
        <p className="text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--accent-brass)]">FIELD GUIDE</p>
        <ModalCloseButton onClick={onClose} />
      </header>
      <div
        data-testid="field-guide-scroll"
        tabIndex={0}
        role="region"
        aria-label="Field Guide rules"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 md:px-5"
      >
        <h2 id="field-guide-title" className="font-serif text-2xl text-white sm:text-3xl">
          How to Read the Bare Planet
        </h2>
        <p id="field-guide-desc" className="mt-1 text-sm text-[var(--ink-secondary)]">
          Three rules that turn climate, relief, and isolation into a guess.
        </p>
        <ol className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {CARDS.map((card) => (
            <li key={card.title} className="rounded-2xl border border-[var(--border-subtle)] bg-black/20 p-4">
              <p className="text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--accent-emerald)]">{card.eyebrow}</p>
              <h3 className="font-serif mt-1 text-xl text-white">{card.title}</h3>
              {card.art}
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">{card.body}</p>
            </li>
          ))}
        </ol>
      </div>
      <footer
        data-testid="field-guide-footer"
        className="flex shrink-0 justify-end border-t border-white/12 bg-[var(--surface-card)] px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-5"
      >
        <Link
          href="/play/daily"
          className="btn-primary inline-flex min-h-11 cursor-pointer items-center whitespace-nowrap rounded-full px-5 py-2 text-sm"
        >
          Play Today&apos;s 5
        </Link>
      </footer>
    </AccessibleDialog>
  );
}
