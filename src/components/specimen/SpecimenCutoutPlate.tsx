"use client";

import { useState } from "react";
import { safeImageSrc } from "@/lib/safeUrl";

type Props = {
  src: string;
  alt: string;
  speciesId: string;
  className?: string;
};

export function SpecimenCutoutPlate({ src, alt, speciesId, className }: Props) {
  const [failed, setFailed] = useState(false);
  const safeSrc = safeImageSrc(src);

  if (failed || !safeSrc) {
    const decorative = alt.trim().length === 0;
    return (
      <div
        className={`flex h-full w-full items-center justify-center bg-[#0b1210] px-3 text-center text-sm text-[var(--ink-secondary)] ${className ?? ""}`}
        role={decorative ? undefined : "img"}
        aria-label={decorative ? undefined : alt}
        aria-hidden={decorative ? true : undefined}
      >
        Field plate unavailable
      </div>
    );
  }

  return (
    <div className={`specimen-cutout-stage relative h-full w-full overflow-hidden ${className ?? ""}`}>
      {/* Same-origin transparent field plates; fallback covers load failures. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={safeSrc}
        alt={alt}
        className="specimen-cutout-image relative z-[1] h-full w-full object-contain object-center p-3"
        data-photo-fit="contain"
        data-photo-species={speciesId}
        data-testid="specimen-cutout-plate"
        onError={() => setFailed(true)}
        loading="lazy"
      />
    </div>
  );
}
