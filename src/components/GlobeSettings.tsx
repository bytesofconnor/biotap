"use client";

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
            className={`inline-flex min-h-11 items-center rounded-full px-3 text-xs ${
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

export function GlobeSettings({ open, settings, onChange, onClose, placement = "below" }: Props) {
  if (!open) return null;
  return (
    <div
      data-testid="globe-settings-panel"
      className={`hud-panel absolute z-50 w-[min(92vw,320px)] rounded-2xl p-4 text-left shadow-[0_16px_40px_rgba(0,0,0,0.45)] ${
        placement === "above" ? "bottom-12 right-0" : "right-0 top-12"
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
      <label className="mt-3 flex min-h-11 items-center justify-between gap-3 text-sm text-[var(--ink-primary)]">
        Start on Today&apos;s Globe
        <input
          type="checkbox"
          checked={settings.startOnTodaysGlobe}
          onChange={(event) => onChange({ ...settings, startOnTodaysGlobe: event.target.checked })}
        />
      </label>
      <label className="mt-3 flex min-h-11 items-center justify-between gap-3 text-sm text-[var(--ink-primary)]">
        Confirm Pin
        <input
          type="checkbox"
          checked={settings.tapToConfirm === true}
          onChange={(event) => onChange({ ...settings, tapToConfirm: event.target.checked })}
        />
      </label>
      <label className="mt-1 flex min-h-11 items-center justify-between gap-3 text-sm text-[var(--ink-primary)]">
        3D specimens
        <input
          type="checkbox"
          checked={settings.specimens3d !== false}
          onChange={(event) => onChange({ ...settings, specimens3d: event.target.checked })}
        />
      </label>
      <label className="mt-1 flex min-h-11 items-center justify-between gap-3 text-sm text-[var(--ink-primary)]">
        Hold to Place
        <input
          type="checkbox"
          checked={settings.holdToPlace}
          onChange={(event) => onChange({ ...settings, holdToPlace: event.target.checked })}
        />
      </label>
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
      <label className="mt-3 block text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-muted)]">
        INERTIA SENSITIVITY
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(settings.inertiaSensitivity * 100)}
          onChange={(event) =>
            onChange({ ...settings, inertiaSensitivity: Number(event.target.value) / 100 })
          }
          className="mt-2 w-full"
        />
      </label>
    </div>
  );
}
