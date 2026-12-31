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

function PhotoUnavailable({ alt, className }: { alt: string; className?: string }) {
  const decorative = alt.trim().length === 0;
  return (
    <div
      className={`flex items-center justify-center bg-[#0c1412] px-3 text-center text-sm text-[#c5d2cb] ${className ?? ""}`}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : alt}
      aria-hidden={decorative ? true : undefined}
    >
      Photo unavailable
    </div>
  );
}

function SpecimenPhotoInner({ speciesId, src, alt, variant, className }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [loaded, setLoaded] = useState(false);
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
  const imgSrc = safeSrc && retry > 0 ? `${safeSrc}${safeSrc.includes("?") ? "&" : "?"}retry=${retry}` : safeSrc;

  const onError = () => {
    setLoaded(false);
    if (retry < 1) {
      setRetry(1);
      return;
    }
    setFailed(true);
  };

  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) setLoaded(true);
  }, [imgSrc]);

  if (failed || !imgSrc) {
    return <PhotoUnavailable alt={alt} className={className} />;
  }

  if (variant === "thumb") {
    return (
      <span className={`relative block overflow-hidden ${className ?? ""}`}>
        {/* External Wikimedia photos; fallback covers load failures. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={imgSrc}
          alt={alt}
          className="h-full w-full object-cover"
          style={{ objectPosition, opacity: loaded ? 1 : 0 }}
          data-photo-fit="cover"
          data-photo-species={speciesId}
          onLoad={() => setLoaded(true)}
          onError={onError}
          loading="eager"
          referrerPolicy="no-referrer"
        />
      </span>
    );
  }

  if (variant === "cover") {
    return (
      <span className={`relative block h-full w-full overflow-hidden ${className ?? ""}`}>
        {/* External Wikimedia photos; fallback covers load failures. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={imgSrc}
          alt={alt}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition, opacity: loaded ? 1 : 0 }}
          data-photo-fit="cover"
          data-photo-species={speciesId}
          onLoad={() => setLoaded(true)}
          onError={onError}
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
          src={imgSrc}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl"
          style={{ objectPosition, opacity: loaded ? 0.45 : 0 }}
          referrerPolicy="no-referrer"
        />
      ) : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={imgSrc}
        alt={alt}
        className={`relative h-full w-full ${fit === "contain" ? "object-contain" : "object-cover"}`}
        style={{ objectPosition, opacity: loaded ? 1 : 0 }}
        data-photo-fit={fit}
        data-photo-species={speciesId}
        onLoad={() => setLoaded(true)}
        onError={onError}
        loading="eager"
        referrerPolicy="no-referrer"
      />
    </div>
  );
}

export function SpecimenPhoto(props: Props) {
  return <SpecimenPhotoInner key={props.src} {...props} />;
}
