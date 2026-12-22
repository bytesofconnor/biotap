"use client";

import { AccessibleDialog } from "@/components/AccessibleDialog";
import { FieldGuideDiagram } from "@/components/art/BioTapIcons";

type Props = {
  open: boolean;
  onClose: () => void;
};

const TIPS = [
  {
    title: "Latitude & Climate Bands",
    body: "Equatorial rainforest belts stay warm and wet. Around 30° north and south, dry subtropical deserts take over. Farther poleward, boreal taiga gives way to Arctic tundra. Turn on Lat Lines (or press G) to see these bands on the globe.",
    art: <FieldGuideDiagram rule={1} className="mt-3 h-auto w-full" title="Latitude and climate bands" />,
  },
  {
    title: "Mountain Chains & Rain Shadows",
    body: "The Andes, Himalayas, and Rockies lift moist air into alpine refugia. On the leeward side, rain shadows open arid basins where desert specialists persist.",
    art: <FieldGuideDiagram rule={2} className="mt-3 h-auto w-full" title="Mountain chains and rain shadows" />,
  },
  {
    title: "Island Endemism & Wallace's Line",
    body: "Madagascar, the Galápagos, New Zealand, and Wallacea sit behind deep-water trenches. Those barriers keep evolutionary lineages apart even when islands look close on the globe.",
    art: <FieldGuideDiagram rule={3} className="mt-3 h-auto w-full" title="Island endemism and Wallace's Line" />,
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
