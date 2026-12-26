"use client";

import { useId, useRef } from "react";
import { createPortal } from "react-dom";
import { FlightDownload } from "@/components/FlightDownload";
import { GUARD_TIMING_OPTIONS, type GuardTimingMs } from "@/domain/tap-mode";
import { ModalCloseButton } from "@/components/ModalCloseButton";
import { useModalFocus } from "@/lib/a11y/useModalFocus";
import type { PlayerSettings } from "@/lib/storage";

type Props = {
  open: boolean;
  settings: PlayerSettings;
  onChange: (next: PlayerSettings) => void;
  onClose: () => void;
  placement?: "below" | "above";
  variant?: "popover" | "sheet";
  latLines?: boolean;
  onLatLinesChange?: (on: boolean) => void;
};

function TimingRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: GuardTimingMs;
  onChange: (value: GuardTimingMs) => void;
}) {
  return (
    <fieldset className="mt-3">
      <legend className="text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-muted)]">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {GUARD_TIMING_OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(option)}
            className={`inline-flex h-11 min-h-11 items-center rounded-xl px-3 text-xs ${
              value === option
                ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]"
                : "border border-white/15 text-[var(--ink-secondary)]"
            }`}
          >
            {option}ms
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="mt-2 flex min-h-11 items-center justify-between gap-3 text-sm text-[var(--ink-primary)]">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors ${
          checked ? "border-[var(--accent-brass)] bg-[var(--accent-brass)]" : "border-white/15 bg-white/10"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-[#f3ead7] shadow transition-transform ${
            checked ? "left-6" : "left-0.5"
          }`}
        />
      </button>
    </label>
  );
}

function SettingsBody({
  settings,
  onChange,
  latLines = true,
  onLatLinesChange,
}: {
  settings: PlayerSettings;
  onChange: (next: PlayerSettings) => void;
  latLines?: boolean;
  onLatLinesChange?: (on: boolean) => void;
}) {
  const inertia = Math.round(settings.inertiaSensitivity * 100);
  return (
    <>
      {onLatLinesChange && (
        <ToggleRow
          label="Latitude guides"
          checked={latLines}
          onChange={onLatLinesChange}
        />
      )}
      <ToggleRow
        label="Start on Today's Globe"
        checked={settings.startOnTodaysGlobe}
        onChange={(startOnTodaysGlobe) => onChange({ ...settings, startOnTodaysGlobe })}
      />
      <ToggleRow
        label="Confirm Pin"
        checked={settings.tapToConfirm === true}
        onChange={(tapToConfirm) => onChange({ ...settings, tapToConfirm })}
      />
      <ToggleRow
        label="3D specimens"
        checked={settings.specimens3d !== false}
        onChange={(specimens3d) => onChange({ ...settings, specimens3d })}
      />
      <ToggleRow
        label="Hold to Place"
        checked={settings.holdToPlace}
        onChange={(holdToPlace) => onChange({ ...settings, holdToPlace })}
      />
      <TimingRow
        label="POST-DRAG GUARD"
        value={settings.dragGuardMs}
        onChange={(dragGuardMs) => onChange({ ...settings, dragGuardMs })}
      />
      <TimingRow
        label="POST-PINCH GUARD"
        value={settings.pinchGuardMs}
        onChange={(pinchGuardMs) => onChange({ ...settings, pinchGuardMs })}
      />
      <label className="mt-3 flex flex-col gap-2 text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-muted)]">
        <span className="flex items-center justify-between gap-3">
          <span>INERTIA SENSITIVITY</span>
          <span className="tnum text-[var(--ink-secondary)]">{inertia}</span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={inertia}
          onChange={(event) =>
            onChange({ ...settings, inertiaSensitivity: Number(event.target.value) / 100 })
          }
          className="box-border h-10 w-full max-w-full accent-[var(--accent-brass)]"
        />
      </label>
      <div className="mt-4 border-t border-white/10 pt-3">
        <FlightDownload variant="compact" />
      </div>
    </>
  );
}

export function GlobeSettings({
  open,
  settings,
  onChange,
  onClose,
  placement = "below",
  variant = "popover",
  latLines = true,
  onLatLinesChange,
}: Props) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  useModalFocus(open, onClose, panelRef);

  if (!open) return null;

  if (variant === "sheet") {
    if (typeof document === "undefined") return null;
    return createPortal(
      <div className="pointer-events-none fixed inset-0 z-[80]" data-testid="globe-settings-sheet-root">
        <button
          type="button"
          data-testid="globe-settings-backdrop"
          aria-label="Close globe settings"
          tabIndex={-1}
          className="pointer-events-auto absolute inset-x-0 top-0 bottom-[calc(5.35rem+env(safe-area-inset-bottom))] cursor-pointer bg-[rgba(0,0,0,0.6)]"
          onClick={onClose}
        />
        <div
          ref={panelRef}
          data-testid="globe-settings-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className="globe-settings-sheet pointer-events-auto absolute inset-x-0 z-[81] flex max-h-[min(78dvh,calc(100dvh-6.5rem))] flex-col overflow-hidden rounded-t-[20px] border border-white/12 bg-[var(--surface-card)] pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_rgba(0,0,0,0.5)]"
        >
          <div className="flex shrink-0 flex-col items-center pt-2">
            <span className="h-1 w-9 rounded-full bg-white/30" aria-hidden />
          </div>
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/12 bg-[var(--surface-card)] px-4 pb-2 pt-2">
            <h2 id={titleId} className="font-serif text-lg text-white">
              Globe Settings
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close globe settings"
              className="btn-ghost inline-flex h-11 min-h-11 w-11 min-w-11 items-center justify-center rounded-full text-lg text-[var(--ink-primary)]"
            >
              ×
            </button>
          </div>
          <div
            tabIndex={0}
            role="region"
            aria-label="Globe settings controls"
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4"
          >
            <SettingsBody settings={settings} onChange={onChange} latLines={latLines} onLatLinesChange={onLatLinesChange} />
          </div>
        </div>
      </div>,
      document.body,
    );
  }

  return (
    <div
      ref={panelRef}
      data-testid="globe-settings-panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      className={`absolute z-50 max-h-[min(72dvh,calc(100dvh-6.5rem))] w-[min(calc(100vw-2rem),320px)] overflow-x-hidden overflow-y-auto rounded-2xl border border-white/12 bg-[var(--surface-card)] p-4 text-left shadow-[0_16px_40px_rgba(0,0,0,0.45)] ${
        placement === "above" ? "bottom-[calc(100%+0.5rem)] right-0" : "right-0 top-12"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id={titleId} className="font-serif text-lg text-white">
          Globe Settings
        </h2>
        <ModalCloseButton onClick={onClose} />
      </div>
      <SettingsBody settings={settings} onChange={onChange} latLines={latLines} onLatLinesChange={onLatLinesChange} />
    </div>
  );
}
