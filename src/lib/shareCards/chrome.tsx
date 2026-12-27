import type { ReactNode } from "react";
import { SHARE_CARD_HEIGHT, SHARE_CARD_WIDTH } from "@/lib/shareCardParams";

export const CARD = {
  width: SHARE_CARD_WIDTH,
  height: SHARE_CARD_HEIGHT,
  bgTop: "#0A120F",
  bgBottom: "#13221C",
  brass: "#D9B26F",
  brassSoft: "#E5B35C",
  ink: "#F2F5F0",
  muted: "#8FA696",
  secondary: "#B8C7BC",
  emerald: "#4CD68A",
  slate: "#13221C",
} as const;

export const ACCENT_HEX: Record<string, string> = {
  brass: "#E5B35C",
  emerald: "#4CD68A",
  clay: "#D08A5A",
  dusk: "#8FB4D4",
  moss: "#A3B56B",
  ivory: "#F0E6D2",
};

export function CardShell({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        width: `${CARD.width}px`,
        height: `${CARD.height}px`,
        display: "flex",
        position: "relative",
        background: `linear-gradient(165deg, ${CARD.bgTop} 0%, ${CARD.bgBottom} 100%)`,
        color: CARD.ink,
        fontFamily: "Georgia, serif",
        overflow: "hidden",
      }}
    >
      <ContourField />
      <div
        style={{
          position: "absolute",
          top: "22px",
          left: "22px",
          right: "22px",
          bottom: "22px",
          display: "flex",
          border: `2px solid ${CARD.brass}`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "30px",
          left: "30px",
          right: "30px",
          bottom: "30px",
          display: "flex",
          border: `1px solid rgba(217,178,111,0.45)`,
        }}
      />
      <RegistrationTicks />
      <div
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          padding: "52px 56px 44px",
        }}
      >
        {children}
      </div>
    </div>
  );
}

function ContourField() {
  return (
    <svg
      width={CARD.width}
      height={CARD.height}
      viewBox={`0 0 ${CARD.width} ${CARD.height}`}
      style={{ position: "absolute", top: 0, left: 0 }}
    >
      {Array.from({ length: 11 }, (_, index) => {
        const y = 70 + index * 96;
        const d = `M0 ${y} C 140 ${y - 28}, 260 ${y + 34}, 420 ${y - 8} S 720 ${y + 26}, 900 ${y - 12}`;
        return <path key={index} d={d} fill="none" stroke="rgba(217,178,111,0.10)" strokeWidth="1.4" />;
      })}
    </svg>
  );
}

function RegistrationTicks() {
  const tick = (top: number, left: number, rotate: number) => (
    <div
      key={`${top}-${left}`}
      style={{
        position: "absolute",
        top: `${top}px`,
        left: `${left}px`,
        width: "18px",
        height: "18px",
        display: "flex",
        borderTop: `2px solid ${CARD.brass}`,
        borderLeft: `2px solid ${CARD.brass}`,
        transform: `rotate(${rotate}deg)`,
      }}
    />
  );
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex" }}>
      {tick(16, 16, 0)}
      {tick(16, CARD.width - 34, 90)}
      {tick(CARD.height - 34, 16, 270)}
      {tick(CARD.height - 34, CARD.width - 34, 180)}
    </div>
  );
}

export function CardFooter({ host, stamp }: { host: string; stamp: string }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-end",
        marginTop: "auto",
        paddingTop: "18px",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            display: "flex",
            fontSize: "16px",
            letterSpacing: "0.18em",
            color: CARD.brass,
            fontFamily: "sans-serif",
          }}
        >
          {stamp}
        </div>
        <div style={{ display: "flex", fontSize: "18px", color: CARD.muted, marginTop: "6px", fontFamily: "sans-serif" }}>
          {host}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          fontSize: "15px",
          letterSpacing: "0.12em",
          color: CARD.secondary,
          fontFamily: "sans-serif",
        }}
      >
        FIELD ATLAS
      </div>
    </div>
  );
}

export function DottedGlobe({ size = 280 }: { size?: number }) {
  const dots: Array<{ x: number; y: number }> = [];
  for (let row = 0; row < 11; row += 1) {
    for (let col = 0; col < 18; col += 1) {
      const x = 18 + col * 15;
      const y = 16 + row * 14;
      const dx = x - size / 2;
      const dy = y - size / 2;
      if (dx * dx + dy * dy < (size / 2 - 10) ** 2) dots.push({ x, y });
    }
  }
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size / 2} cy={size / 2} r={size / 2 - 4} fill="rgba(10,18,15,0.35)" stroke="rgba(217,178,111,0.28)" />
      {dots.map((dot, index) => (
        <circle key={index} cx={dot.x} cy={dot.y} r="1.6" fill="rgba(184,199,188,0.35)" />
      ))}
    </svg>
  );
}
