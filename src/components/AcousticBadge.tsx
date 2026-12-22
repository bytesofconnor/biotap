"use client";

type Props = {
  playing: boolean;
  compact?: boolean;
};

export function AcousticBadge({ playing, compact = false }: Props) {
  return (
    <div
      className={`acoustic-badge flex items-center justify-center rounded-xl border border-[#e6a84c]/40 bg-[#1a1408]/70 ${
        compact ? "h-10 w-10" : "h-16 w-16"
      } ${playing ? "is-playing" : ""}`}
      aria-hidden
    >
      <svg viewBox="0 0 48 48" className={compact ? "h-7 w-7" : "h-10 w-10"}>
        <rect x="6" y="20" width="3.2" height="8" rx="1.4" fill="#e6a84c" className="wave-bar wave-bar-1" />
        <rect x="12" y="14" width="3.2" height="20" rx="1.4" fill="#e6a84c" className="wave-bar wave-bar-2" />
        <rect x="18" y="10" width="3.2" height="28" rx="1.4" fill="#f0c36a" className="wave-bar wave-bar-3" />
        <rect x="24" y="16" width="3.2" height="16" rx="1.4" fill="#e6a84c" className="wave-bar wave-bar-4" />
        <rect x="30" y="12" width="3.2" height="24" rx="1.4" fill="#e6a84c" className="wave-bar wave-bar-5" />
        <rect x="36" y="18" width="3.2" height="12" rx="1.4" fill="#c9923a" className="wave-bar wave-bar-6" />
      </svg>
    </div>
  );
}
