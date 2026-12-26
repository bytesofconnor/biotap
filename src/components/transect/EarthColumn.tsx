"use client";

import { useCallback, useRef, type KeyboardEvent, type PointerEvent } from "react";
import {
  TRANSECT_MAX_METERS,
  TRANSECT_MIN_METERS,
  VERTICAL_ZONES,
  clampTransectMeters,
  formatMeters,
  metersToUnit,
  unitToMeters,
  type TransectSpecies,
} from "@/domain/transect";

type Props = {
  meters: number;
  onChange: (meters: number) => void;
  locked: boolean;
  reveal?: TransectSpecies | null;
  guessMeters?: number | null;
};

function bandStyle(minMeters: number, maxMeters: number) {
  const topUnit = metersToUnit(maxMeters);
  const bottomUnit = metersToUnit(minMeters);
  const naturalPct = (topUnit - bottomUnit) * 100;
  const heightPct = Math.max(7.5, naturalPct);
  const topPct = (1 - topUnit) * 100;
  return {
    top: `${Math.max(0, Math.min(100 - heightPct, topPct - Math.max(0, heightPct - naturalPct) / 2))}%`,
    height: `${heightPct}%`,
  };
}

export function EarthColumn({ meters, onChange, locked, reveal, guessMeters }: Props) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragging = useRef(false);

  const setFromClientY = useCallback(
    (clientY: number) => {
      const track = trackRef.current;
      if (!track || locked) return;
      const rect = track.getBoundingClientRect();
      const unit = 1 - (clientY - rect.top) / rect.height;
      onChange(unitToMeters(unit));
    },
    [locked, onChange],
  );

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (locked) return;
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    setFromClientY(event.clientY);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || locked) return;
    setFromClientY(event.clientY);
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    dragging.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (locked) return;
    const step = event.shiftKey ? 250 : 50;
    if (event.key === "ArrowUp" || event.key === "ArrowRight") {
      event.preventDefault();
      onChange(clampTransectMeters(meters + step));
    } else if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
      event.preventDefault();
      onChange(clampTransectMeters(meters - step));
    } else if (event.key === "Home") {
      event.preventDefault();
      onChange(TRANSECT_MIN_METERS);
    } else if (event.key === "End") {
      event.preventDefault();
      onChange(TRANSECT_MAX_METERS);
    } else if (event.key === "PageUp") {
      event.preventDefault();
      onChange(clampTransectMeters(meters + 500));
    } else if (event.key === "PageDown") {
      event.preventDefault();
      onChange(clampTransectMeters(meters - 500));
    }
  };

  const markerUnit = metersToUnit(locked && guessMeters != null ? guessMeters : meters);
  const markerTop = `clamp(14px, ${(1 - markerUnit) * 100}%, calc(100% - 14px))`;
  const seaTop = `${(1 - metersToUnit(0)) * 100}%`;

  return (
    <div className="flex min-h-0 items-stretch gap-2" data-testid="earth-column-wrap">
      <div
        ref={trackRef}
        role="slider"
        tabIndex={locked ? -1 : 0}
        aria-label="Guessed altitude or depth. Tap or drag to place."
        aria-valuemin={TRANSECT_MIN_METERS}
        aria-valuemax={TRANSECT_MAX_METERS}
        aria-valuenow={locked && guessMeters != null ? guessMeters : meters}
        aria-valuetext={formatMeters(locked && guessMeters != null ? guessMeters : meters)}
        aria-disabled={locked}
        data-testid="earth-column"
        className={`relative h-[min(30dvh,228px)] w-[92px] shrink-0 touch-none overflow-hidden rounded-[28px] border border-white/15 shadow-[0_18px_40px_rgba(0,0,0,0.35)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] sm:w-[108px] md:h-[min(38dvh,340px)] md:w-[124px] ${
          locked ? "cursor-default" : "cursor-pointer"
        }`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: `linear-gradient(to top,
              #03101f 0%,
              #0a2d5c ${metersToUnit(-1000) * 100}%,
              #0b6f86 ${metersToUnit(-200) * 100}%,
              #2ec4b6 ${metersToUnit(0) * 100}%,
              #c4b15a ${metersToUnit(600) * 100}%,
              #1f6a38 ${metersToUnit(1800) * 100}%,
              #5d6d62 ${metersToUnit(3500) * 100}%,
              #e8eef3 100%)`,
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 border-t border-dashed border-white/70"
          style={{ top: seaTop }}
        />
        {reveal ? (
          <div
            data-testid="transect-true-band"
            className="absolute inset-x-1 rounded-lg border-2 border-[#f6d48a] bg-[#f0c36d]/45 shadow-[0_0_22px_rgba(240,195,109,0.7)]"
            style={bandStyle(reveal.minMeters, reveal.maxMeters)}
          />
        ) : null}
        <div
          data-testid="transect-marker"
          className="absolute left-1/2 z-10 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#e5b35c] shadow-[0_0_16px_rgba(229,179,92,0.85)]"
          style={{ top: markerTop }}
        />
      </div>
      <div className="relative h-[min(30dvh,228px)] min-w-0 flex-1 md:h-[min(38dvh,340px)]" aria-hidden="true">
        {VERTICAL_ZONES.map((zone) => {
          const mid = (zone.minMeters + zone.maxMeters) / 2;
          const top = Math.min(92, Math.max(8, (1 - metersToUnit(mid)) * 100));
          return (
            <div
              key={zone.id}
              className="absolute right-0 left-0 -translate-y-1/2"
              style={{ top: `${top}%` }}
            >
              <p className="truncate text-[11px] leading-tight font-semibold tracking-[0.04em] text-[var(--ink-primary)]">
                {zone.shortName}
              </p>
              <p className="truncate text-[11px] leading-tight text-[var(--ink-muted)]">{formatMeters(zone.minMeters)}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
