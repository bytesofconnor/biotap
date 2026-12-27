"use client";

import { useId, type ReactNode } from "react";

type Props = {
  disabled: boolean;
  busy: boolean;
  error: string | null;
  photoDataUrl?: string;
  speciesName: string;
  stamp?: ReactNode;
  onPick: (file: File | undefined) => void;
  onRemove: () => void;
};

function CameraMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        d="M8.2 7.2 9.4 5.4h5.2l1.2 1.8H19a2 2 0 0 1 2 2v8.2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9.2a2 2 0 0 1 2-2h3.2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="13.1" r="3.15" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function FieldPhotoPicker({
  disabled,
  busy,
  error,
  photoDataUrl,
  speciesName,
  stamp,
  onPick,
  onRemove,
}: Props) {
  const inputId = useId();

  return (
    <div className="mt-3">
      <p className="text-sm text-[var(--ink-secondary)]" id={`${inputId}-label`}>
        Personal field photo
      </p>
      <input
        id={inputId}
        data-testid="life-photo-input"
        type="file"
        accept="image/*"
        disabled={disabled || busy}
        className="sr-only"
        aria-labelledby={`${inputId}-label`}
        onChange={(event) => {
          const file = event.target.files?.[0];
          onPick(file);
          event.target.value = "";
        }}
      />
      {photoDataUrl ? (
        <figure className="specimen-field-snapshot mt-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoDataUrl} alt={`Your field photo of ${speciesName}`} />
          {stamp}
          <div className="mt-2 flex flex-wrap gap-2">
            <label
              htmlFor={inputId}
              className={`inline-flex min-h-11 items-center rounded-full border border-[var(--border-control)] px-3 text-sm text-[var(--ink-primary)] ${
                disabled || busy ? "cursor-not-allowed opacity-60" : "cursor-pointer"
              }`}
            >
              Replace photo
            </label>
            <button
              type="button"
              data-testid="life-photo-remove"
              disabled={disabled || busy}
              onClick={onRemove}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-sm text-[var(--ink-secondary)] disabled:cursor-not-allowed"
            >
              Remove photo
            </button>
          </div>
        </figure>
      ) : (
        <label
          htmlFor={inputId}
          data-testid="life-photo-picker"
          className={`specimen-photo-picker mt-2 ${disabled || busy ? "is-disabled" : ""}`}
        >
          <CameraMark />
          <span>{busy ? "Compressing photo…" : disabled ? "Stamp Wild or Zoo to attach a photo" : "Add field photo"}</span>
        </label>
      )}
      {error ? <p className="mt-1 text-sm text-[var(--accent-coral)]">{error}</p> : null}
    </div>
  );
}
