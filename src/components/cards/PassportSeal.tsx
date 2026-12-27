"use client";

import { useId } from "react";

type Props = {
  kind: "wild" | "zoo";
  year: string;
  size?: "sm" | "md";
  pressed?: boolean;
  decorative?: boolean;
  testId?: string;
};

export function PassportSeal({
  kind,
  year,
  size = "md",
  pressed = false,
  decorative = false,
  testId,
}: Props) {
  const uid = useId().replace(/:/g, "");
  const ink = kind === "zoo" ? "#8ee0b0" : "#e5b35c";
  const inkDeep = kind === "zoo" ? "#3ea86c" : "#b8863a";
  const label = kind === "zoo" ? "ZOO" : "WILD";
  const title = `${kind === "zoo" ? "Zoo / Sanctuary" : "Wild"} passport seal ${year}`;
  const ticks = Array.from({ length: 36 }, (_, index) => {
    const angle = (index / 36) * Math.PI * 2 - Math.PI / 2;
    const inner = index % 3 === 0 ? 33.2 : 34.4;
    return {
      x1: 44 + Math.cos(angle) * inner,
      y1: 44 + Math.sin(angle) * inner,
      x2: 44 + Math.cos(angle) * 37.4,
      y2: 44 + Math.sin(angle) * 37.4,
    };
  });

  return (
    <span
      className={`passport-seal ${kind === "zoo" ? "is-zoo" : "is-wild"} ${size === "sm" ? "is-sm" : ""} ${
        pressed ? "is-pressed" : ""
      }`}
      data-testid={testId}
      aria-hidden={decorative ? true : undefined}
    >
      <svg viewBox="0 0 88 88" role={decorative ? undefined : "img"} aria-label={decorative ? undefined : title}>
        {decorative ? null : <title>{title}</title>}
        <defs>
          <radialGradient id={`${uid}-wash`} cx="38%" cy="32%" r="70%">
            <stop offset="0%" stopColor={ink} stopOpacity="0.2" />
            <stop offset="100%" stopColor="#0b1410" stopOpacity="0.08" />
          </radialGradient>
        </defs>
        <circle cx="44" cy="44" r="40.4" fill={`url(#${uid}-wash)`} />
        <circle cx="44" cy="44" r="39.2" fill="none" stroke={ink} strokeWidth="1.35" />
        <circle cx="44" cy="44" r="36.1" fill="none" stroke={inkDeep} strokeWidth="0.7" strokeOpacity="0.9" />
        {ticks.map((tick, index) => (
          <line
            key={index}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            stroke={ink}
            strokeWidth={index % 3 === 0 ? 1.05 : 0.55}
            strokeLinecap="round"
            opacity={index % 3 === 0 ? 0.95 : 0.55}
          />
        ))}
        <circle cx="44" cy="44" r="31.4" fill="none" stroke={ink} strokeWidth="0.85" />
        <path
          d="M22.5 30.5c4.8-1.6 8.4.4 10.2 3.6M65.5 30.5c-4.8-1.6-8.4.4-10.2 3.6M22.5 57.5c4.8 1.6 8.4-.4 10.2-3.6M65.5 57.5c-4.8 1.6-8.4-.4-10.2-3.6"
          fill="none"
          stroke={ink}
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <path d="M44 18.8v4.2M44 65v4.2M18.8 44h4.2M65 44h4.2" stroke={ink} strokeWidth="1.05" strokeLinecap="round" />
        <text
          x="44"
          y="41.2"
          textAnchor="middle"
          fill={ink}
          fontSize={kind === "zoo" ? "13.5" : "15"}
          fontWeight="700"
          letterSpacing="1.6"
          fontFamily="IBM Plex Sans, system-ui, sans-serif"
        >
          {label}
        </text>
        <text
          x="44"
          y="54.4"
          textAnchor="middle"
          fill={ink}
          fontSize="9.2"
          fontWeight="600"
          letterSpacing="1.8"
          fontFamily="IBM Plex Sans, system-ui, sans-serif"
        >
          {year}
        </text>
      </svg>
    </span>
  );
}
