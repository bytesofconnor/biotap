type EmblemProps = {
  className?: string;
};

export function DailyGlobeEmblem({ className }: EmblemProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <ellipse cx="32" cy="32" rx="10" ry="22" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M10 32h44M14 22h36M14 42h36" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="40" cy="24" r="3.2" fill="currentColor" />
    </svg>
  );
}

export function ConnectionsEmblem({ className }: EmblemProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {[0, 1, 2, 3].map((row) =>
        [0, 1, 2, 3].map((col) => (
          <rect
            key={`${row}-${col}`}
            x={12 + col * 11}
            y={12 + row * 11}
            width="8"
            height="8"
            rx="1.6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        )),
      )}
    </svg>
  );
}

export function CousinsEmblem({ className }: EmblemProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="22" cy="30" r="11" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="42" cy="30" r="11" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="M32 18v8M26 46h12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="22" cy="30" r="3" fill="currentColor" />
      <circle cx="42" cy="30" r="3" fill="currentColor" />
    </svg>
  );
}

export function TransectEmblem({ className }: EmblemProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M12 46 L24 28 L34 36 L50 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 52h40" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M18 52v-8M28 52v-14M40 52v-10M50 52V22" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

export function CompletionSeal({ className }: EmblemProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M10 16.5 14 20.5 22.5 11.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
