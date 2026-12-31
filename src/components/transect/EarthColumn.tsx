"use client";

import { useCallback, useRef, type KeyboardEvent, type PointerEvent } from "react";
import {
  TRANSECT_MAX_METERS,
  TRANSECT_MIN_METERS,
  VERTICAL_ZONES,
  clampTransectMeters,
  formatMeters,
  metersToUnit,
  snapMetersForZone,
  unitToMeters,
  zoneForMeters,
  type TransectSpecies,
} from "@/domain/transect";
import styles from "@/components/transect/transect.module.css";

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

function zoneBandStyle(minMeters: number, maxMeters: number) {
  const top = (1 - metersToUnit(maxMeters)) * 100;
  const bottom = (1 - metersToUnit(minMeters)) * 100;
  return {
    top: `${Math.max(0, top)}%`,
    height: `${Math.max(4, bottom - top)}%`,
  };
}

function BiomeContours({ seaTop }: { seaTop: string }) {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 100 200"
      preserveAspectRatio="none"
    >
      <path d="M8 28 L22 12 L34 24 L48 8 L62 22 L78 10 L92 26" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.4" />
      <path d="M10 34 L26 20 L40 32 L54 16 L70 30 L88 18" fill="none" stroke="rgba(232,238,243,0.35)" strokeWidth="1" />
      <path d="M6 78 C 22 72, 30 84, 46 76 S 74 70, 94 80" fill="none" stroke="rgba(18,48,28,0.45)" strokeWidth="1.2" />
      <path d="M8 86 C 28 80, 40 92, 58 84 S 82 78, 94 88" fill="none" stroke="rgba(18,48,28,0.28)" strokeWidth="1" />
      <path
        d="M4 0 C 18 6, 28 -4, 42 2 S 68 8, 82 1 S 96 6, 100 0"
        fill="none"
        stroke="rgba(255,255,255,0.78)"
        strokeWidth="1.6"
        strokeDasharray="4 3"
        transform={`translate(0 ${Number.parseFloat(seaTop) * 2})`}
      />
      <path d="M12 168 C 28 176, 40 160, 56 170 S 80 180, 92 166" fill="none" stroke="rgba(140,190,230,0.38)" strokeWidth="1.2" />
      <path d="M10 180 C 30 188, 46 172, 64 184 S 84 190, 94 176" fill="none" stroke="rgba(140,190,230,0.28)" strokeWidth="1" />
      <path d="M18 190 L 50 198 L 82 188" fill="none" stroke="rgba(90,140,190,0.4)" strokeWidth="1.3" />
    </svg>
  );
}

export function EarthColumn({ meters, onChange, locked, reveal, guessMeters }: Props) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragging = useRef(false);
  const activeMeters = locked && guessMeters != null ? guessMeters : meters;
  const activeZone = zoneForMeters(activeMeters);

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
    event.preventDefault();
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    setFromClientY(event.clientY);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || locked) return;
    event.preventDefault();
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

  const markerUnit = metersToUnit(activeMeters);
  const markerTop = `clamp(14px, ${(1 - markerUnit) * 100}%, calc(100% - 14px))`;
  const seaTop = `${(1 - metersToUnit(0)) * 100}%`;
  const zonesTopFirst = [...VERTICAL_ZONES].reverse();

  return (
    <div className="flex h-full min-h-0 items-stretch gap-1.5" data-testid="earth-column-wrap">
      <div
        ref={trackRef}
        role="slider"
        tabIndex={locked ? -1 : 0}
        aria-label="Guessed altitude or depth. Tap or drag to place."
        aria-valuemin={TRANSECT_MIN_METERS}
        aria-valuemax={TRANSECT_MAX_METERS}
        aria-valuenow={activeMeters}
        aria-valuetext={formatMeters(activeMeters)}
        aria-disabled={locked}
        data-testid="earth-column"
        className={`relative h-full min-h-[264px] w-[68px] shrink-0 touch-none overflow-hidden rounded-[var(--radius-card)] border border-white/15 shadow-[0_18px_40px_rgba(0,0,0,0.35)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] sm:w-[76px] md:w-[92px] ${
          locked ? "cursor-default" : "cursor-pointer"
        }`}
        style={{ touchAction: "none" }}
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
        <BiomeContours seaTop={seaTop} />
        <div
          aria-hidden="true"
          className={`${styles.zoneIllumination} pointer-events-none absolute inset-x-0 bg-white/18`}
          style={zoneBandStyle(activeZone.minMeters, activeZone.maxMeters)}
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 border-t border-dashed border-white/70"
          style={{ top: seaTop }}
        />
        {reveal ? (
          <div
            data-testid="transect-true-band"
            className={`${styles.bandReveal} absolute inset-x-1 rounded-lg border-2 border-[#f6d48a] bg-[#f0c36d]/45 shadow-[0_0_22px_rgba(240,195,109,0.7)]`}
            style={bandStyle(reveal.minMeters, reveal.maxMeters)}
          />
        ) : null}
        <div
          data-testid="transect-marker"
          className="absolute left-1/2 z-10 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#e5b35c] shadow-[0_0_16px_rgba(229,179,92,0.85)]"
          style={{ top: markerTop }}
        />
      </div>
      <div className="flex h-full min-h-[264px] min-w-0 flex-1 flex-col justify-between py-0.5" role="group" aria-label="Vertical zones">
        {zonesTopFirst.map((zone) => {
          const active = zone.id === activeZone.id;
          return (
            <button
              key={zone.id}
              type="button"
              data-testid={`transect-zone-${zone.id}`}
              aria-pressed={active}
              disabled={locked}
              className={`flex min-h-11 w-full cursor-pointer flex-col items-start justify-center rounded-xl px-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] disabled:cursor-default ${
                active
                  ? "bg-[var(--accent-brass-tint)] text-[var(--accent-brass)]"
                  : "text-[var(--ink-primary)]"
              }`}
              onClick={() => {
                if (locked) return;
                onChange(snapMetersForZone(zone));
              }}
            >
              <span className="w-full text-[11px] leading-tight font-semibold tracking-[0.03em]">{zone.shortName}</span>
              <span className={`w-full text-[11px] leading-tight ${active ? "text-[var(--accent-brass)]" : "text-[var(--ink-muted)]"}`}>
                {formatMeters(snapMetersForZone(zone))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
