"use client";

import { useId } from "react";
import type { PathTier } from "@/content/learningPaths";

const ENAMEL = "#0D1512";
const BRASS_HI = "#E5C17B";
const BRASS = "#C89B4B";
const BRASS_DEEP = "#8C6A32";
const EMERALD = "#34D399";
const EMERALD_DEEP = "#1E7A56";

const TITLES: Record<PathTier, string> = {
  easy: "Field Foundations seal",
  medium: "Biogeographer seal",
  hard: "Master Field Naturalist seal",
};

type Props = {
  tier: PathTier;
  earned?: boolean;
  className?: string;
};

function ReededBezel({ brassId }: { brassId: string }) {
  const ticks = Array.from({ length: 36 }, (_, index) => {
    const angle = (index / 36) * Math.PI * 2;
    return {
      x1: 24 + Math.cos(angle) * 19.4,
      y1: 24 + Math.sin(angle) * 19.4,
      x2: 24 + Math.cos(angle) * 21.5,
      y2: 24 + Math.sin(angle) * 21.5,
    };
  });
  return (
    <g>
      <circle cx="24" cy="24" r="22.2" fill={`url(#${brassId})`} />
      <circle cx="24" cy="24" r="19.2" fill={ENAMEL} />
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
      <circle cx="24" cy="24" r="17.6" fill="none" stroke={BRASS} strokeWidth="0.7" />
      <circle cx="24" cy="24" r="16.2" fill="none" stroke={EMERALD_DEEP} strokeWidth="0.5" strokeOpacity="0.85" />
    </g>
  );
}

function FoundationsMark() {
  return (
    <g>
      <circle cx="24" cy="24" r="7.2" fill="none" stroke={BRASS_HI} strokeWidth="1.15" />
      <path d="M24 15.4v3.2M24 29.4v3.2M15.4 24h3.2M29.4 24h3.2" stroke={BRASS} strokeWidth="1.05" strokeLinecap="round" />
      <path d="M24 18.6l1.7 5.4-1.7 1.6-1.7-1.6z" fill={EMERALD} />
      <path d="M24 29.4l-1.7-5.4 1.7-1.6 1.7 1.6z" fill={BRASS_DEEP} />
      <circle cx="24" cy="24" r="1.35" fill={BRASS_HI} />
    </g>
  );
}

function BiogeographerMark() {
  return (
    <g>
      <path
        d="M13.8 28.6c2.4-1.4 4.6-1.4 7 0s4.6 1.4 7 0 4.6-1.4 7 0"
        fill="none"
        stroke={EMERALD}
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M14.6 24.2c2.2-1.2 4.2-1.2 6.4 0s4.2 1.2 6.4 0 4.2-1.2 6.4 0"
        fill="none"
        stroke={BRASS}
        strokeWidth="0.95"
        strokeLinecap="round"
      />
      <path
        d="M16.2 19.8c1.8-1 3.6-1 5.4 0s3.6 1 5.4 0 3.6-1 5.4 0"
        fill="none"
        stroke={BRASS_HI}
        strokeWidth="0.85"
        strokeLinecap="round"
      />
      <path d="M18.4 31.6c1.8 2.6 4.2 3.8 5.6 3.8s3.8-1.2 5.6-3.8" fill="none" stroke={EMERALD_DEEP} strokeWidth="1" />
    </g>
  );
}

function MasterNaturalistMark() {
  return (
    <g>
      <path d="M12.8 31.4L19.6 19.8l4.2 6.2 4.6-8.6 7.8 14z" fill={EMERALD_DEEP} fillOpacity="0.7" />
      <path
        d="M12.8 31.4L19.6 19.8l4.2 6.2 4.6-8.6 7.8 14"
        fill="none"
        stroke={EMERALD}
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path d="M21.4 31.4l3.4-5.2 2.4 3.2 3.2-4.6 4.8 6.6" fill="#10241C" />
      <path d="M16.6 17.2c2.8-2.4 12-2.4 14.8 0" fill="none" stroke={BRASS_HI} strokeWidth="1.05" strokeLinecap="round" />
      <circle cx="24" cy="15.4" r="1.15" fill={BRASS_HI} />
    </g>
  );
}

export function CertificationSeal({ tier, earned = false, className }: Props) {
  const uid = useId().replace(/:/g, "");
  const title = TITLES[tier];
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      role="img"
      aria-label={title}
      data-testid={`cert-seal-${tier}`}
      opacity={earned ? 1 : 0.92}
    >
      <title>{title}</title>
      <defs>
        <linearGradient id={`${uid}-brass`} x1="12%" y1="8%" x2="88%" y2="92%">
          <stop offset="0%" stopColor="#F3D79A" />
          <stop offset="42%" stopColor={BRASS_HI} />
          <stop offset="100%" stopColor={BRASS} />
        </linearGradient>
      </defs>
      <ReededBezel brassId={`${uid}-brass`} />
      {tier === "easy" ? <FoundationsMark /> : null}
      {tier === "medium" ? <BiogeographerMark /> : null}
      {tier === "hard" ? <MasterNaturalistMark /> : null}
    </svg>
  );
}
