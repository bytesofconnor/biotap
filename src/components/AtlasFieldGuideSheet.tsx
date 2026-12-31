"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AccessibleDialog } from "@/components/AccessibleDialog";
import { AtlasSheetDismiss } from "@/components/AtlasSheetDismiss";
import { DriverIcon } from "@/components/art/BioTapIcons";
import { artDriverId } from "@/components/art/artIds";
import {
  atlasGuideConcept,
  exampleSpeciesForGuideItem,
  guideItemCounts,
  prefersReducedMotion,
  type AtlasGuideKind,
} from "@/lib/atlas/fieldGuideCopy";
import { isDriverId } from "@/lib/earthForces/drivers";

type Props = {
  open: boolean;
  closing?: boolean;
  kind: AtlasGuideKind | null;
  highlightId?: string | null;
  discoveredIds: Set<string>;
  activeId: string | null;
  onClose: () => void;
  onFilter: (kind: AtlasGuideKind, id: string) => void;
};

export function AtlasFieldGuideSheet({
  open,
  closing = false,
  kind,
  highlightId = null,
  discoveredIds,
  activeId,
  onClose,
  onFilter,
}: Props) {
  const titleId = useId();
  const descId = useId();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [heldKind, setHeldKind] = useState<AtlasGuideKind | null>(kind);
  const [entered, setEntered] = useState(false);
  if (kind && kind !== heldKind) setHeldKind(kind);
  if (!open && entered) setEntered(false);
  const activeKind = kind ?? heldKind;
  const concept = activeKind ? atlasGuideConcept(activeKind) : null;
  const shown = entered && open && !closing;

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => setEntered(true));
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const scrollY = window.scrollY;
    const { style } = document.body;
    const previous = {
      position: style.position,
      top: style.top,
      width: style.width,
      overflow: style.overflow,
    };
    style.position = "fixed";
    style.top = `-${scrollY}px`;
    style.width = "100%";
    style.overflow = "hidden";
    return () => {
      style.position = previous.position;
      style.top = previous.top;
      style.width = previous.width;
      style.overflow = previous.overflow;
      if (typeof window.scrollTo === "function") window.scrollTo(0, scrollY);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !highlightId) return;
    const frame = window.requestAnimationFrame(() => {
      const container = scrollRef.current;
      const card = container?.querySelector<HTMLElement>(`[data-guide-card="${highlightId}"]`);
      if (!container || !card) return;
      const top = card.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop;
      const nextTop = Math.max(0, top - 8);
      if (typeof container.scrollTo === "function") {
        container.scrollTo({
          top: nextTop,
          behavior: prefersReducedMotion() ? "auto" : "smooth",
        });
      } else {
        container.scrollTop = nextTop;
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open, highlightId, kind]);

  if (!concept) return null;

  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      describedBy={descId}
      overlayClassName="atlas-guide-overlay"
      overlayShown={shown}
      className={`atlas-guide-sheet topo-card relative z-10 flex max-h-[min(85dvh,calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-0.75rem))] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] sm:max-h-[min(85dvh,calc(100dvh-2rem))] sm:rounded-[var(--radius-card)] ${
        shown ? "is-shown" : ""
      }`}
    >
      <AtlasSheetDismiss
        onDismiss={onClose}
        testId="atlas-guide-dismiss"
        className="sticky top-0 z-10 flex shrink-0 flex-col bg-[var(--surface-card)]"
      >
        <div className="flex justify-center pt-2 sm:hidden" aria-hidden="true">
          <span className="atlas-guide-handle" />
        </div>
        <header className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-3 pb-2 pt-1 sm:px-4 sm:pt-3">
          <button
            type="button"
            onClick={onClose}
            data-testid="atlas-guide-back"
            className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full border border-[var(--border-control)] bg-[var(--surface-elevated)] px-3 text-sm font-medium text-[var(--ink-primary)]"
          >
            <span aria-hidden="true">←</span>
            Back
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
              FIELD GUIDE
            </p>
            <h2 id={titleId} className="truncate font-serif text-xl leading-tight text-[var(--ink-primary)]">
              {concept.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            data-testid="atlas-guide-close"
            className="btn-icon h-11 w-11 shrink-0 cursor-pointer rounded-full text-xl leading-none"
          >
            ×
          </button>
        </header>
      </AtlasSheetDismiss>
      <div
        ref={scrollRef}
        data-testid="atlas-guide-scroll"
        tabIndex={0}
        role="region"
        aria-label="Field guide details"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4"
      >
        <p id={descId} className="text-sm leading-relaxed text-[var(--ink-primary)]">
          {concept.sentence}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">{concept.tip}</p>
        <ul className="mt-4 flex flex-col gap-3">
          {concept.items.map((item) => {
            const counts = guideItemCounts(concept.kind, item.id, discoveredIds);
            const example = exampleSpeciesForGuideItem(item);
            const filtering = activeId === item.id;
            const highlighted = highlightId === item.id;
            return (
              <li
                key={item.id}
                data-guide-card={item.id}
                data-testid={`atlas-guide-card-${item.id}`}
                className={`rounded-2xl border p-3 ${
                  highlighted
                    ? "border-[var(--accent-brass)] bg-[var(--accent-brass-tint)]"
                    : "border-[var(--border-subtle)] bg-black/20"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-serif text-lg text-[var(--ink-primary)]">
                      {concept.kind === "force" && isDriverId(item.id) ? (
                        <DriverIcon driverId={artDriverId(item.id)} size={16} />
                      ) : null}
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-[length:var(--text-xs)] text-[var(--ink-muted)]">
                      {counts.found}/{counts.total} discovered
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-pressed={filtering}
                    data-testid={`atlas-guide-filter-${item.id}`}
                    onClick={() => onFilter(concept.kind, item.id)}
                    className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full px-3 text-[length:var(--text-xs)] font-medium ${
                      filtering
                        ? "bg-[var(--accent-emerald)] text-[var(--ink-on-emerald)]"
                        : "border border-[var(--border-control)] bg-[var(--surface-elevated)] text-[var(--ink-primary)]"
                    }`}
                  >
                    {filtering ? "✓ Filtering" : "Filter to this"}
                  </button>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">{item.blurb}</p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">Field tip: {item.tip}</p>
                <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                  Example: <span className="text-[var(--ink-primary)]">{example.commonName}</span>
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </AccessibleDialog>
  );
}
