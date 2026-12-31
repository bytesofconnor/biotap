import type { DossierShareCard } from "@/lib/shareCardParams";
import { CARD, CardFooter, CardShell } from "@/lib/shareCards/chrome";
import { EmblemMedallion } from "@/lib/shareCards/emblemMark";
import type { BiogeographicRealm } from "@/domain/types";

const REALM_DOTS: Record<BiogeographicRealm, { x: number; y: number }> = {
  Nearctic: { x: 78, y: 58 },
  Neotropical: { x: 92, y: 108 },
  Palearctic: { x: 168, y: 52 },
  Afrotropical: { x: 162, y: 100 },
  Indomalayan: { x: 214, y: 86 },
  Australasian: { x: 236, y: 122 },
  Antarctic: { x: 150, y: 148 },
  Oceanic: { x: 268, y: 78 },
};

export function DossierPassportCard({ card }: { card: DossierShareCard }) {
  const bestLabel = card.bestDaily == null ? "—" : card.bestDaily.toLocaleString("en-US");
  return (
    <CardShell>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: "18px",
              letterSpacing: "0.28em",
              color: CARD.brass,
              fontFamily: "sans-serif",
            }}
          >
            FIELD DOSSIER
          </div>
          <div style={{ display: "flex", fontSize: "15px", color: CARD.muted, marginTop: "8px", fontFamily: "sans-serif" }}>
            EXPEDITION PASSPORT · N° {card.passport}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            border: `1px solid ${CARD.brass}`,
            borderRadius: "999px",
            padding: "8px 14px",
            color: CARD.brass,
            fontSize: "14px",
            letterSpacing: "0.14em",
            fontFamily: "sans-serif",
          }}
        >
          WALLACEA
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "center", marginTop: "28px" }}>
        <EmblemMedallion emblem={card.emblem} color={card.color} rank={card.rank} />
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: "22px" }}>
        <div style={{ display: "flex", fontSize: "46px", color: CARD.ink, lineHeight: 1.05 }}>{card.name}</div>
        <div
          style={{
            display: "flex",
            marginTop: "12px",
            background: "rgba(217,178,111,0.16)",
            border: `1px solid ${CARD.brass}`,
            borderRadius: "999px",
            padding: "8px 18px",
            color: CARD.brassSoft,
            fontSize: "20px",
            fontFamily: "sans-serif",
          }}
        >
          {card.rank}
        </div>
        <div style={{ display: "flex", marginTop: "10px", color: CARD.secondary, fontSize: "20px", fontFamily: "sans-serif" }}>
          {card.realm} · {card.focus}
        </div>
      </div>

      <div style={{ display: "flex", marginTop: "28px", gap: "12px" }}>
        <StatCell value={`${card.found} / ${card.total}`} label={`Species · ${card.discoveredPct} discovered`} />
        <StatCell value={bestLabel} label="Best Daily · of 1,000" />
        <StatCell value={String(card.expeditions)} label="Expeditions · Daily + modes" />
      </div>

      <div style={{ display: "flex", marginTop: "26px", gap: "18px" }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            background: "rgba(0,0,0,0.22)",
            borderRadius: "18px",
            padding: "14px 16px 12px",
          }}
        >
          <div style={{ display: "flex", fontSize: "13px", letterSpacing: "0.16em", color: CARD.muted, fontFamily: "sans-serif" }}>
            REALM DISCOVERY
          </div>
          <RealmMap homeRealm={card.homeRealm} discovered={card.discoveredRealms} />
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "250px",
            background: "rgba(0,0,0,0.22)",
            borderRadius: "18px",
            padding: "14px 16px 12px",
          }}
        >
          <div style={{ display: "flex", fontSize: "13px", letterSpacing: "0.16em", color: CARD.muted, fontFamily: "sans-serif" }}>
            FIELD STREAK
          </div>
          <div style={{ display: "flex", marginTop: "8px", color: CARD.ink, fontSize: "28px" }}>{card.streak}</div>
          <div style={{ display: "flex", gap: "8px", marginTop: "16px" }}>
            {card.pips.map((pip, index) => (
              <div
                key={index}
                style={{
                  width: "22px",
                  height: "22px",
                  display: "flex",
                  borderRadius: "999px",
                  background: pip ? CARD.emerald : "rgba(143,166,150,0.22)",
                  border: `1px solid ${pip ? CARD.emerald : "rgba(143,166,150,0.4)"}`,
                }}
              />
            ))}
          </div>
          <div style={{ display: "flex", marginTop: "10px", color: CARD.muted, fontSize: "13px", fontFamily: "sans-serif" }}>
            Last 7 days
          </div>
        </div>
      </div>

      <CardFooter host={card.host} stamp="WALLACEA · FIELD ATLAS" />
    </CardShell>
  );
}

function StatCell({ value, label }: { value: string; label: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        background: "rgba(0,0,0,0.22)",
        borderRadius: "16px",
        padding: "14px 12px",
      }}
    >
      <div style={{ display: "flex", fontSize: "28px", color: CARD.ink }}>{value}</div>
      <div style={{ display: "flex", marginTop: "6px", fontSize: "13px", color: CARD.muted, fontFamily: "sans-serif" }}>{label}</div>
    </div>
  );
}

function RealmMap({
  homeRealm,
  discovered,
}: {
  homeRealm: string;
  discovered: BiogeographicRealm[];
}) {
  const found = new Set(discovered);
  return (
    <svg width="300" height="168" viewBox="0 0 300 168" style={{ marginTop: "8px" }}>
      {Array.from({ length: 9 }, (_, row) =>
        Array.from({ length: 16 }, (_, col) => {
          const x = 12 + col * 18;
          const y = 10 + row * 17;
          const dx = (x - 150) / 140;
          const dy = (y - 84) / 74;
          if (dx * dx + dy * dy > 1) return null;
          return <circle key={`${row}-${col}`} cx={x} cy={y} r="1.5" fill="rgba(184,199,188,0.28)" />;
        }),
      )}
      {(Object.keys(REALM_DOTS) as BiogeographicRealm[]).map((realm) => {
        const point = REALM_DOTS[realm];
        const isHome = homeRealm === realm;
        const isFound = found.has(realm);
        const fill = isHome ? CARD.brass : isFound ? CARD.emerald : "rgba(143,166,150,0.35)";
        return <circle key={realm} cx={point.x} cy={point.y} r={isHome ? 7 : 5.5} fill={fill} />;
      })}
    </svg>
  );
}
