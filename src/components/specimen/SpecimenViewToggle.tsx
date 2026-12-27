"use client";

import type { SpecimenStageView } from "@/lib/specimenMedia";

type Props = {
  primary: "3d" | "plate";
  view: SpecimenStageView;
  onView: (next: SpecimenStageView) => void;
  overlay?: boolean;
  wide?: boolean;
  testId?: string;
};

export function SpecimenViewToggle({
  primary,
  view,
  onView,
  overlay = false,
  wide = false,
  testId = "specimen-view-toggle",
}: Props) {
  const segmentClass = (active: boolean) =>
    `inline-flex h-10 min-h-11 w-full min-w-0 cursor-pointer items-center justify-center rounded-full px-2.5 text-xs font-medium tracking-[0.02em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)] focus-visible:ring-offset-1 ${
      overlay ? "focus-visible:ring-offset-black/50" : "focus-visible:ring-offset-[var(--surface-card)]"
    } ${active ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]" : "text-[var(--ink-secondary)]"}`;

  return (
    <div
      className={`${
        overlay ? "absolute bottom-2 left-2 z-[3] bg-black/55" : wide ? "mt-3 bg-[var(--surface-elevated)]" : "mt-2 bg-white/5"
      } inline-grid ${wide ? "w-[12.5rem] max-w-full" : "w-[7.75rem]"} grid-cols-2 rounded-full border border-white/10 p-0.5`}
      data-testid={testId}
      role="group"
      aria-label="Specimen view"
    >
      <button type="button" aria-pressed={view === primary} onClick={() => onView(primary)} className={segmentClass(view === primary)}>
        {primary === "3d" ? "3D" : "Plate"}
      </button>
      <button type="button" aria-pressed={view === "photo"} onClick={() => onView("photo")} className={segmentClass(view === "photo")}>
        Photo
      </button>
    </div>
  );
}
