import { ACCENT_HEX } from "@/lib/shareCards/chrome";

export function EmblemMedallion({
  emblem,
  color,
  rank,
  size = 228,
}: {
  emblem: string;
  color: string;
  rank: string;
  size?: number;
}) {
  const ink = ACCENT_HEX[color] ?? ACCENT_HEX.brass;
  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        display: "flex",
        position: "relative",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          width: `${size}px`,
          height: `${size}px`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "999px",
          border: `6px solid ${ink}`,
          background: "radial-gradient(circle at 35% 30%, #1b2c23 0%, #0a120f 70%)",
        }}
      >
        {emblemSvg(emblem, ink, size * 0.62)}
      </div>
      <div
        style={{
          position: "absolute",
          right: "6px",
          bottom: "10px",
          width: "58px",
          height: "58px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "999px",
          background: "#0A120F",
          border: `3px solid ${ink}`,
          color: ink,
          fontSize: "13px",
          fontFamily: "sans-serif",
          letterSpacing: "0.04em",
        }}
      >
        {rank
          .split(" ")
          .map((part) => part[0] ?? "")
          .join("")
          .slice(0, 2)
          .toUpperCase()}
      </div>
    </div>
  );
}

function emblemSvg(emblem: string, ink: string, size: number) {
  if (emblem === "owl") {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64">
        <path d="M20 28c0-8 5-14 12-14s12 6 12 14v8c0 7-5 12-12 12s-12-5-12-12z" fill="none" stroke={ink} strokeWidth="2.2" />
        <circle cx="26.5" cy="30" r="2.2" fill={ink} />
        <circle cx="37.5" cy="30" r="2.2" fill={ink} />
        <path d="M32 33.5 29.5 38h5z" fill={ink} />
        <path d="M22 22 18 16M42 22l4-6" fill="none" stroke={ink} strokeWidth="2.2" />
      </svg>
    );
  }
  if (emblem === "fox") {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64">
        <path d="M18 40c2-10 8-16 14-16s12 6 14 16" fill="none" stroke={ink} strokeWidth="2.2" />
        <path d="M20 28 16 16l10 8M44 28l4-12-10 8" fill="none" stroke={ink} strokeWidth="2.2" />
        <circle cx="27" cy="34" r="1.6" fill={ink} />
        <circle cx="37" cy="34" r="1.6" fill={ink} />
        <path d="M32 37v4" fill="none" stroke={ink} strokeWidth="2.2" />
      </svg>
    );
  }
  if (emblem === "whale") {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64">
        <path
          d="M14 36c6-10 16-14 26-12 6 1 10 5 12 10-6 6-16 9-26 7-6-1-10-3-12-5z"
          fill="none"
          stroke={ink}
          strokeWidth="2.2"
        />
        <path d="M46 28c4-6 8-7 10-6-2 4-2 7 0 10" fill="none" stroke={ink} strokeWidth="2.2" />
        <circle cx="24" cy="34" r="1.5" fill={ink} />
      </svg>
    );
  }
  if (emblem === "fern") {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64">
        <path d="M32 50V16" fill="none" stroke={ink} strokeWidth="2.2" />
        <path
          d="M32 22c-8 0-12 4-14 8M32 22c8 0 12 4 14 8M32 30c-9 1-13 5-15 9M32 30c9 1 13 5 15 9M32 38c-8 1-12 4-13 8M32 38c8 1 12 4 13 8"
          fill="none"
          stroke={ink}
          strokeWidth="2.2"
        />
      </svg>
    );
  }
  if (emblem === "moth") {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64">
        <path d="M32 20v26" fill="none" stroke={ink} strokeWidth="2.2" />
        <path d="M32 28c-10-10-20-8-20 2 0 8 10 12 20 6" fill="none" stroke={ink} strokeWidth="2.2" />
        <path d="M32 28c10-10 20-8 20 2 0 8-10 12-20 6" fill="none" stroke={ink} strokeWidth="2.2" />
        <path d="M28 18c-2-4-6-5-8-4M36 18c2-4 6-5 8-4" fill="none" stroke={ink} strokeWidth="2.2" />
      </svg>
    );
  }
  if (emblem === "heron") {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64">
        <path d="M22 46c2-10 8-16 14-22 2 6 8 10 14 12" fill="none" stroke={ink} strokeWidth="2.2" />
        <path d="M36 24c6-2 12 0 14 4" fill="none" stroke={ink} strokeWidth="2.2" />
        <path d="M48 28h6" fill="none" stroke={ink} strokeWidth="2.2" />
        <path d="M28 46v6M34 46v6" fill="none" stroke={ink} strokeWidth="2.2" />
      </svg>
    );
  }
  if (emblem === "beetle") {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64">
        <ellipse cx="32" cy="34" rx="12" ry="14" fill="none" stroke={ink} strokeWidth="2.2" />
        <path d="M32 20v28M20 30H12M44 30h8M20 40H13M44 40h7M24 22l-4-6M40 22l4-6" fill="none" stroke={ink} strokeWidth="2.2" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64">
      <circle cx="32" cy="32" r="16" fill="none" stroke={ink} strokeWidth="2.2" />
      <path d="M32 16v6M32 42v6M16 32h6M42 32h6" fill="none" stroke={ink} strokeWidth="2.2" />
      <path d="M32 32 40 22" fill="none" stroke={ink} strokeWidth="2.2" />
      <circle cx="32" cy="32" r="2.2" fill={ink} />
    </svg>
  );
}
