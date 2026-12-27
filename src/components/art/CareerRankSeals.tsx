"use client";

import * as React from "react";
import type { CareerRankSealId } from "./artIds";

export type CareerRankSealProps = React.SVGProps<SVGSVGElement> & {
  size?: number | string;
  title?: string;
  rankId: CareerRankSealId;
};

const ENAMEL = "#0D1512";
const BRASS_HI = "#E5C17B";
const BRASS = "#C89B4B";
const BRASS_DEEP = "#8C6A32";
const EMERALD = "#34D399";
const EMERALD_DEEP = "#1E7A56";

function ReededBezel({ brassId }: { brassId: string }) {
  const ticks = Array.from({ length: 48 }, (_, index) => {
    const angle = (index / 48) * Math.PI * 2;
    const inner = 28.15;
    const outer = 30.55;
    return {
      x1: 32 + Math.cos(angle) * inner,
      y1: 32 + Math.sin(angle) * inner,
      x2: 32 + Math.cos(angle) * outer,
      y2: 32 + Math.sin(angle) * outer,
    };
  });
  return (
    <g>
      <circle cx="32" cy="32" r="30.8" fill={`url(#${brassId})`} />
      <circle cx="32" cy="32" r="28.05" fill={ENAMEL} />
      {ticks.map((tick, index) => (
        <line
          key={index}
          x1={tick.x1}
          y1={tick.y1}
          x2={tick.x2}
          y2={tick.y2}
          stroke={index % 2 === 0 ? BRASS_HI : BRASS_DEEP}
          strokeWidth="0.55"
          strokeLinecap="round"
        />
      ))}
      <circle cx="32" cy="32" r="26.4" fill="none" stroke={BRASS} strokeWidth="0.7" />
      <circle cx="32" cy="32" r="24.7" fill="none" stroke={EMERALD_DEEP} strokeWidth="0.55" strokeOpacity="0.85" />
    </g>
  );
}

function SealDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-brass`} x1="12%" y1="8%" x2="88%" y2="92%">
        <stop offset="0%" stopColor="#F3D79A" />
        <stop offset="42%" stopColor={BRASS_HI} />
        <stop offset="100%" stopColor={BRASS} />
      </linearGradient>
      <radialGradient id={`${uid}-enamel`} cx="38%" cy="32%" r="70%">
        <stop offset="0%" stopColor="#173026" />
        <stop offset="100%" stopColor={ENAMEL} />
      </radialGradient>
      <linearGradient id={`${uid}-leaf`} x1="20%" y1="90%" x2="80%" y2="10%">
        <stop offset="0%" stopColor={EMERALD_DEEP} />
        <stop offset="100%" stopColor={EMERALD} />
      </linearGradient>
    </defs>
  );
}

function TrailScribeArt({ uid }: { uid: string }) {
  return (
    <g>
      <path
        d="M16.5 41.5C20 36.8 24.2 34.8 32 34.8C39.8 34.8 44 36.8 47.5 41.5"
        fill="none"
        stroke={EMERALD}
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M18.8 38.6C22.4 35.4 26.4 34.2 32 34.2C37.6 34.2 41.6 35.4 45.2 38.6"
        fill="none"
        stroke={BRASS}
        strokeWidth="0.7"
        strokeOpacity="0.7"
      />
      <rect x="22.2" y="20.4" width="16.4" height="18.6" rx="1.6" fill="#13221B" stroke={`url(#${uid}-brass)`} strokeWidth="1.15" />
      <path d="M25.2 24.2H35.6M25.2 27.4H35.6M25.2 30.6H33.2" stroke={BRASS_HI} strokeWidth="0.7" strokeLinecap="round" />
      <path
        d="M39.8 18.6C41.6 22.8 41.2 28.6 37.4 34.8L34.8 33.4C38.2 28.2 38.6 23.4 37.2 19.6Z"
        fill={`url(#${uid}-brass)`}
      />
      <path d="M37.1 19.2L40.6 17.4L39.4 21.2Z" fill={BRASS_HI} />
      <path d="M35.4 34.2L33.6 38.8" stroke={BRASS} strokeWidth="1.05" strokeLinecap="round" />
    </g>
  );
}

function RidgeWalkerArt({ uid }: { uid: string }) {
  return (
    <g>
      <path d="M14.8 40.8L23.6 26.4L28.4 33.2L34.8 22.6L49.2 40.8Z" fill={EMERALD_DEEP} fillOpacity="0.55" />
      <path
        d="M14.8 40.8L23.6 26.4L28.4 33.2L34.8 22.6L49.2 40.8"
        fill="none"
        stroke={`url(#${uid}-leaf)`}
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path d="M21.2 40.8L27.6 31.4L31.2 36.2L36.6 28.8L44.8 40.8" fill="#0F241C" fillOpacity="0.7" />
      <path
        d="M18.4 24.8C23.6 20.6 40.4 20.6 45.6 24.8"
        fill="none"
        stroke={`url(#${uid}-brass)`}
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <circle cx="32" cy="21.4" r="1.35" fill={BRASS_HI} />
    </g>
  );
}

function CanopyReaderArt({ uid }: { uid: string }) {
  return (
    <g>
      <circle cx="32" cy="20.6" r="4.1" fill={`url(#${uid}-brass)`} />
      <path d="M32 14.6V16.2M32 25V26.6M26 20.6H27.6M36.4 20.6H38" stroke={BRASS_HI} strokeWidth="0.7" strokeLinecap="round" />
      <path d="M32 27.4V43.2" stroke={BRASS} strokeWidth="1.45" strokeLinecap="round" />
      <path
        d="M32 29.2C26.4 28.4 21.6 31.6 20.4 36.4C25.8 35.2 29.4 33.4 32 31.2C34.6 33.4 38.2 35.2 43.6 36.4C42.4 31.6 37.6 28.4 32 29.2Z"
        fill={`url(#${uid}-leaf)`}
      />
      <path
        d="M32 33.6C27.8 33.2 24.2 35.6 23.2 39.2C27.4 38.2 30.2 36.8 32 35.2C33.8 36.8 36.6 38.2 40.8 39.2C39.8 35.6 36.2 33.2 32 33.6Z"
        fill={EMERALD}
        fillOpacity="0.82"
      />
      <path d="M18.6 42.6C23.4 40.4 40.6 40.4 45.4 42.6" fill="none" stroke={BRASS} strokeWidth="0.85" />
      <path d="M20.8 45.2C24.8 43.6 39.2 43.6 43.2 45.2" fill="none" stroke={EMERALD_DEEP} strokeWidth="0.8" />
    </g>
  );
}

function RangeMapperArt({ uid }: { uid: string }) {
  return (
    <g>
      <circle cx="32" cy="32.4" r="11.6" fill="none" stroke={BRASS} strokeWidth="0.7" strokeOpacity="0.55" />
      <ellipse cx="32" cy="32.4" rx="5.4" ry="11.6" fill="none" stroke={BRASS} strokeWidth="0.65" strokeOpacity="0.5" />
      <path d="M20.6 32.4H43.4M22.4 27.2H41.6M22.4 37.6H41.6" stroke={EMERALD} strokeWidth="0.7" strokeOpacity="0.75" />
      <path
        d="M32 18.8L34.1 28.6L43.8 32.4L34.1 36.2L32 46L29.9 36.2L20.2 32.4L29.9 28.6Z"
        fill={`url(#${uid}-brass)`}
        stroke={BRASS_DEEP}
        strokeWidth="0.45"
      />
      <circle cx="32" cy="32.4" r="2.15" fill={EMERALD} stroke={ENAMEL} strokeWidth="0.6" />
      <path d="M18.8 41.8C23.6 39.2 40.4 39.2 45.2 41.8" fill="none" stroke={EMERALD} strokeWidth="1.2" strokeLinecap="round" />
    </g>
  );
}

function RealmNaturalistArt({ uid }: { uid: string }) {
  return (
    <g>
      <path
        d="M18.4 40.8C16.2 35.6 16.8 28.8 20.6 24.4"
        fill="none"
        stroke={`url(#${uid}-leaf)`}
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M45.6 40.8C47.8 35.6 47.2 28.8 43.4 24.4"
        fill="none"
        stroke={`url(#${uid}-leaf)`}
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path d="M18.8 33.2L21.4 32.4M19.4 28.6L22.1 28.8M45.2 33.2L42.6 32.4M44.6 28.6L41.9 28.8" stroke={EMERALD} strokeWidth="0.9" strokeLinecap="round" />
      <path d="M21.6 36.8C24.8 24.8 39.2 24.8 42.4 36.8C39.2 34.6 24.8 34.6 21.6 36.8Z" fill="#123028" stroke={`url(#${uid}-brass)`} strokeWidth="1.1" />
      <ellipse cx="32" cy="32.2" rx="4.6" ry="8.4" fill="none" stroke={BRASS} strokeWidth="0.7" />
      <path d="M23.4 32.2H40.6" stroke={EMERALD} strokeWidth="0.85" />
      <path d="M24.8 42.8C28.2 40.6 35.8 40.6 39.2 42.8" fill="none" stroke={BRASS_HI} strokeWidth="0.8" />
    </g>
  );
}

function FieldNaturalistArt({ uid }: { uid: string }) {
  return (
    <g>
      <path
        d="M19.2 41.6C16.6 36.4 17.2 29.2 21.2 24.6"
        fill="none"
        stroke={`url(#${uid}-leaf)`}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M44.8 41.6C47.4 36.4 46.8 29.2 42.8 24.6"
        fill="none"
        stroke={`url(#${uid}-leaf)`}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path d="M18.6 34.4L21.3 33.6M19.4 29.6L22.2 29.8M45.4 34.4L42.7 33.6M44.6 29.6L41.8 29.8" stroke={EMERALD} strokeWidth="0.95" strokeLinecap="round" />
      <path
        d="M32 17.6L33.5 21.4L37.5 21.7L34.5 24.2L35.4 28.1L32 26.1L28.6 28.1L29.5 24.2L26.5 21.7L30.5 21.4Z"
        fill={`url(#${uid}-brass)`}
      />
      <circle cx="32" cy="35.4" r="7.1" fill="#10241C" stroke={`url(#${uid}-brass)`} strokeWidth="1.15" />
      <path
        d="M32 30.2C28.8 32.8 28.6 37.6 32 40.6C35.4 37.6 35.2 32.8 32 30.2Z"
        fill={`url(#${uid}-leaf)`}
      />
      <path d="M32 31.4V39.2" stroke={BRASS_HI} strokeWidth="0.7" />
    </g>
  );
}

const ART: Record<CareerRankSealId, (props: { uid: string }) => React.ReactNode> = {
  "trail-scribe": TrailScribeArt,
  "ridge-walker": RidgeWalkerArt,
  "canopy-reader": CanopyReaderArt,
  "range-mapper": RangeMapperArt,
  "realm-naturalist": RealmNaturalistArt,
  "field-naturalist": FieldNaturalistArt,
};

export const CAREER_RANK_SEAL_IDS = Object.keys(ART) as CareerRankSealId[];

export function CareerRankSeal({ rankId, size = 36, title, className, ...props }: CareerRankSealProps) {
  const uid = React.useId().replace(/:/g, "");
  const Art = ART[rankId] ?? TrailScribeArt;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <SealDefs uid={uid} />
      <ReededBezel brassId={`${uid}-brass`} />
      <circle cx="32" cy="32" r="24.2" fill={`url(#${uid}-enamel)`} />
      <Art uid={uid} />
    </svg>
  );
}
