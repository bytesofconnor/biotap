"use client";

import { useState } from "react";
import { safeImageSrc } from "@/lib/safeUrl";

type Props = {
  src: string;
  alt: string;
  className?: string;
};

export function SpecimenImage({ src, alt, className }: Props) {
  const [failed, setFailed] = useState(false);

  const safeSrc = safeImageSrc(src);

  if (failed || !safeSrc) {
    return (
      <div
        className={`flex items-center justify-center bg-[#0c1412] ${className ?? ""}`}
        aria-label={alt}
      >
        <svg viewBox="0 0 120 120" className="h-[70%] w-[70%] text-[#e6a84c]" aria-hidden>
          <rect x="8" y="8" width="104" height="104" rx="10" fill="none" stroke="currentColor" strokeWidth="2" />
          <ellipse cx="60" cy="68" rx="28" ry="18" fill="currentColor" opacity="0.35" />
          <circle cx="78" cy="48" r="10" fill="currentColor" opacity="0.7" />
          <path d="M30 78c12-22 28-30 48-22" fill="none" stroke="currentColor" strokeWidth="3" />
        </svg>
      </div>
    );
  }

  return (
    // External Wikimedia photos; fallback SVG covers load failures.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={safeSrc}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
      loading="lazy"
      referrerPolicy="no-referrer"
    />
  );
}
