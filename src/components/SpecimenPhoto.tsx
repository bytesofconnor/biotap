"use client";

import { useEffect, useRef, useState } from "react";
import {
  binderPhotoPosition,
  photoFitForPlate,
  photoObjectPosition,
  type PhotoFit,
} from "@/domain/photoFraming";
import { safeImageSrc } from "@/lib/safeUrl";

type Props = {
  speciesId: string;
  src: string;
  alt: string;
  variant: "plate" | "thumb" | "cover";
  className?: string;
};

function FallbackMark({ alt, className }: { alt: string; className?: string }) {
  return (
    <div className={`flex items-center justify-center bg-[#0c1412] ${className ?? ""}`} aria-label={alt}>
      <svg viewBox="0 0 120 120" className="h-[70%] w-[70%] text-[#e6a84c]" aria-hidden>
        <rect x="8" y="8" width="104" height="104" rx="10" fill="none" stroke="currentColor" strokeWidth="2" />
        <ellipse cx="60" cy="68" rx="28" ry="18" fill="currentColor" opacity="0.35" />
        <circle cx="78" cy="48" r="10" fill="currentColor" opacity="0.7" />
        <path d="M30 78c12-22 28-30 48-22" fill="none" stroke="currentColor" strokeWidth="3" />
      </svg>
    </div>
  );
}

function SpecimenPhotoInner({ speciesId, src, alt, variant, className }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [plateFit, setPlateFit] = useState<PhotoFit>("contain");
  const objectPosition = variant === "cover" ? binderPhotoPosition(speciesId) : photoObjectPosition(speciesId);
  const fit: PhotoFit = variant === "thumb" || variant === "cover" ? "cover" : plateFit;

  useEffect(() => {
    if (variant !== "plate") return;
    const host = hostRef.current;
    if (!host || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      const box = host.getBoundingClientRect();
      setPlateFit(photoFitForPlate(speciesId, box.width, box.height));
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, [speciesId, variant]);

  const safeSrc = safeImageSrc(src);

  if (failed || !safeSrc) {
    return <FallbackMark alt={alt} className={className} />;
  }

  if (variant === "thumb") {
    return (
      <span className={`relative block overflow-hidden ${className ?? ""}`}>
        {/* External Wikimedia photos; fallback SVG covers load failures. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={safeSrc}
          alt={alt}
          className="h-full w-full object-cover"
          style={{ objectPosition }}
          data-photo-fit="cover"
          data-photo-species={speciesId}
          onError={() => setFailed(true)}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      </span>
    );
  }

  if (variant === "cover") {
    return (
      <span className={`relative block h-full w-full overflow-hidden ${className ?? ""}`}>
        {/* External Wikimedia photos; fallback SVG covers load failures. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={safeSrc}
          alt={alt}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition }}
          data-photo-fit="cover"
          data-photo-species={speciesId}
          onError={() => setFailed(true)}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      </span>
    );
  }

  return (
    <div ref={hostRef} className={`relative h-full w-full overflow-hidden bg-[#0c1412] ${className ?? ""}`}>
      {fit === "contain" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={safeSrc}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full scale-110 object-cover opacity-45 blur-xl"
          style={{ objectPosition }}
          referrerPolicy="no-referrer"
        />
      ) : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={safeSrc}
        alt={alt}
        className={`relative h-full w-full ${fit === "contain" ? "object-contain" : "object-cover"}`}
        style={{ objectPosition }}
        data-photo-fit={fit}
        data-photo-species={speciesId}
        onError={() => setFailed(true)}
        loading="lazy"
        referrerPolicy="no-referrer"
      />
    </div>
  );
}

export function SpecimenPhoto(props: Props) {
  return <SpecimenPhotoInner key={props.src} {...props} />;
}
