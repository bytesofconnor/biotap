export function GlobeSkeleton({ className }: { className?: string }) {
  return (
    <div className={`globe-root relative ${className ?? "h-full w-full"}`} aria-hidden>
      <div className="globe-skeleton">
        <svg viewBox="0 0 200 200" className="h-[72%] w-[72%] max-h-[520px] max-w-[520px]">
          <defs>
            <radialGradient id="globe-skel-fill" cx="38%" cy="32%" r="70%">
              <stop offset="0%" stopColor="#1b3a4a" />
              <stop offset="55%" stopColor="#0d2230" />
              <stop offset="100%" stopColor="#071018" />
            </radialGradient>
          </defs>
          <circle cx="100" cy="100" r="78" fill="url(#globe-skel-fill)" />
          <circle cx="100" cy="100" r="78" fill="none" stroke="#5fa8e6" strokeOpacity="0.55" strokeWidth="1.6" />
          <ellipse cx="100" cy="100" rx="34" ry="78" fill="none" stroke="#5fa8e6" strokeOpacity="0.18" />
          <ellipse cx="100" cy="100" rx="78" ry="28" fill="none" stroke="#5fa8e6" strokeOpacity="0.16" />
        </svg>
      </div>
    </div>
  );
}
