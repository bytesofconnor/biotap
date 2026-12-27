"use client";

import * as React from "react";

type MarkProps = {
  size?: number;
  title?: string;
  className?: string;
};

function MarkShell({
  size = 20,
  title,
  className,
  children,
}: MarkProps & { children: React.ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

export function StreakLanternMark({ size = 20, title, className }: MarkProps) {
  const uid = React.useId().replace(/:/g, "");
  return (
    <MarkShell size={size} title={title} className={className}>
      <defs>
        <linearGradient id={`${uid}-brass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F3D79A" />
          <stop offset="100%" stopColor="#C89B4B" />
        </linearGradient>
        <radialGradient id={`${uid}-flame`} cx="50%" cy="70%" r="70%">
          <stop offset="0%" stopColor="#F6E2A8" />
          <stop offset="55%" stopColor="#E5B35C" />
          <stop offset="100%" stopColor="#C46A2A" />
        </radialGradient>
      </defs>
      <path d="M9.2 4.4H14.8" stroke={`url(#${uid}-brass)`} strokeWidth="1.35" strokeLinecap="round" />
      <path d="M12 4.4V6.3" stroke="#C89B4B" strokeWidth="1.2" strokeLinecap="round" />
      <rect x="7.1" y="6.2" width="9.8" height="12.4" rx="2.1" fill="#13221B" stroke={`url(#${uid}-brass)`} strokeWidth="1.25" />
      <rect x="8.5" y="8.1" width="7" height="7.4" rx="1.2" fill="#0D1512" stroke="#1E7A56" strokeWidth="0.7" />
      <path
        d="M12 9.1C12.7 10.6 14.2 11.2 14.2 13.1A2.2 2.2 0 0 1 9.8 13.1C9.8 12.1 10.4 11.5 10.9 11.1C11 11.8 11.3 12.1 11.7 12.3C11.5 11.1 11.6 10.1 12 9.1Z"
        fill={`url(#${uid}-flame)`}
      />
      <path d="M8.2 19.4H15.8" stroke="#C89B4B" strokeWidth="1.2" strokeLinecap="round" />
    </MarkShell>
  );
}

export function SpeciesLoupeMark({ size = 20, title, className }: MarkProps) {
  const uid = React.useId().replace(/:/g, "");
  return (
    <MarkShell size={size} title={title} className={className}>
      <defs>
        <linearGradient id={`${uid}-brass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F3D79A" />
          <stop offset="100%" stopColor="#C89B4B" />
        </linearGradient>
        <linearGradient id={`${uid}-leaf`} x1="0.2" y1="1" x2="0.8" y2="0">
          <stop offset="0%" stopColor="#1E7A56" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
      </defs>
      <rect x="3.4" y="4.2" width="12.4" height="15.2" rx="1.5" fill="#13221B" stroke={`url(#${uid}-brass)`} strokeWidth="1.15" />
      <path
        d="M6.2 16.6C6.2 12.2 8.8 8.8 13.4 8.2C13.4 12.6 10.8 16.2 6.2 16.6Z"
        fill={`url(#${uid}-leaf)`}
      />
      <path d="M6.4 16.4L12.6 9.2" stroke="#E5C17B" strokeWidth="0.8" strokeLinecap="round" />
      <circle cx="16.3" cy="9.1" r="3.55" fill="#0D1512" stroke={`url(#${uid}-brass)`} strokeWidth="1.2" />
      <circle cx="16.3" cy="9.1" r="2.15" fill="#1E7A56" fillOpacity="0.28" />
      <path d="M18.7 11.6L21.1 14.8" stroke="#C89B4B" strokeWidth="1.45" strokeLinecap="round" />
    </MarkShell>
  );
}

export function ExpeditionCompassMark({ size = 20, title, className }: MarkProps) {
  const uid = React.useId().replace(/:/g, "");
  return (
    <MarkShell size={size} title={title} className={className}>
      <defs>
        <linearGradient id={`${uid}-brass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F3D79A" />
          <stop offset="100%" stopColor="#C89B4B" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12.2" r="8.3" fill="#0D1512" stroke={`url(#${uid}-brass)`} strokeWidth="1.3" />
      <circle cx="12" cy="12.2" r="6.5" fill="none" stroke="#1E7A56" strokeWidth="0.7" />
      <path d="M12 5.4V6.7M12 17.7V19M5.1 12.2H6.4M17.6 12.2H18.9" stroke="#E5C17B" strokeWidth="1" strokeLinecap="round" />
      <path d="M12 7.4L13.5 12.2L12 17L10.5 12.2Z" fill="#C89B4B" />
      <path d="M12 7.4L13.5 12.2H10.5Z" fill="#34D399" />
      <circle cx="12" cy="12.2" r="1.15" fill="#F3D79A" />
    </MarkShell>
  );
}
