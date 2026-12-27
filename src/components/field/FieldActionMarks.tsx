"use client";

type MarkProps = {
  className?: string;
  title?: string;
};

export function FieldCompassSpinner({ className, title }: MarkProps) {
  return (
    <svg
      className={`field-compass-spin ${className ?? ""}`}
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      aria-label={title}
    >
      {title ? <title>{title}</title> : null}
      <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.4" opacity="0.38" />
      <circle
        className="field-compass-meridian"
        cx="12"
        cy="12"
        r="8.25"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeDasharray="14 38"
      />
      <path d="M12 5.2 13.15 12 12 18.8 10.85 12Z" fill="currentColor" />
      <circle cx="12" cy="12" r="1.15" fill="currentColor" />
    </svg>
  );
}

export function FieldSuccessSeal({ className, title }: MarkProps) {
  return (
    <svg
      className={`field-success-seal ${className ?? ""}`}
      viewBox="0 0 32 32"
      width="22"
      height="22"
      fill="none"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      aria-label={title}
    >
      {title ? <title>{title}</title> : null}
      <circle className="field-seal-ring" cx="16" cy="16" r="12.2" stroke="currentColor" strokeWidth="1.5" />
      <circle className="field-seal-wax" cx="16" cy="16" r="9.4" fill="currentColor" opacity="0.16" />
      <path
        className="field-ink-check"
        d="M10.2 16.4 14.1 20.2 22.1 11.6"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FieldCopySeal({ className, title }: MarkProps) {
  return (
    <svg
      className={`field-copy-seal ${className ?? ""}`}
      viewBox="0 0 32 32"
      width="22"
      height="22"
      fill="none"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      aria-label={title}
    >
      {title ? <title>{title}</title> : null}
      <circle className="field-copy-ring field-copy-ring-outer" cx="16" cy="16" r="12.4" stroke="currentColor" strokeWidth="1.35" />
      <circle className="field-copy-ring field-copy-ring-inner" cx="16" cy="16" r="8.8" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
      <path
        className="field-ink-check"
        d="M10.4 16.3 14.2 20 21.8 11.8"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FieldStampMark({ className, title }: MarkProps) {
  return (
    <svg
      className={`field-stamp-mark ${className ?? ""}`}
      viewBox="0 0 32 32"
      width="22"
      height="22"
      fill="none"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      aria-label={title}
    >
      {title ? <title>{title}</title> : null}
      <circle className="field-stamp-plate" cx="16" cy="16" r="11.6" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="16" cy="16" r="8.4" fill="currentColor" opacity="0.16" />
      <path
        className="field-stamp-slash"
        d="M12.1 12.1 19.9 19.9M19.9 12.1 12.1 19.9"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function FieldErrorMark({ className, title }: MarkProps) {
  return (
    <svg
      className={`field-error-mark ${className ?? ""}`}
      viewBox="0 0 32 32"
      width="22"
      height="22"
      fill="none"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      aria-label={title}
    >
      {title ? <title>{title}</title> : null}
      <circle cx="16" cy="16" r="11.4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M16 10.2v7.1" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="16" cy="21.4" r="1.15" fill="currentColor" />
    </svg>
  );
}
