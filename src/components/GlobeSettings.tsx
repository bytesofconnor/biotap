"use client";

import { FlightDownload } from "@/components/FlightDownload";
import { GUARD_TIMING_OPTIONS, type GuardTimingMs } from "@/domain/tap-mode";
import type { PlayerSettings } from "@/lib/storage";

type Props = {
  open: boolean;
  settings: PlayerSettings;
  onChange: (next: PlayerSettings) => void;
  onClose: () => void;
  placement?: "below" | "above";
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
            className={`inline-flex h-10 items-center rounded-xl px-3 text-xs ${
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

export function GlobeSettings({ open, settings, onChange, onClose, placement = "below" }: Props) {
  if (!open) return null;
  const inertia = Math.round(settings.inertiaSensitivity * 100);
  return (
    <div
      data-testid="globe-settings-panel"
      className={`hud-panel absolute z-50 max-h-[min(72dvh,calc(100dvh-6.5rem))] w-[min(calc(100vw-2rem),320px)] overflow-x-hidden overflow-y-auto rounded-2xl p-4 text-left shadow-[0_16px_40px_rgba(0,0,0,0.45)] ${
        placement === "above" ? "bottom-[calc(100%+0.5rem)] right-0" : "right-0 top-12"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="font-serif text-lg text-white">Globe Settings</p>
        <button
          type="button"
          onClick={onClose}
          className="btn-ghost inline-flex min-h-11 items-center rounded-full px-3 text-sm"
        >
          Close
        </button>
      </div>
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
    </div>
  );
}
