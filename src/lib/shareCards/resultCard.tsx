import { CONNECTIONS_TIER_META } from "@/domain/connections";
import { distanceTier, distanceTierColor, formatShareKm } from "@/lib/shareDistance";
import type {
  ConnectionsResultShareCard,
  CousinsResultShareCard,
  DailyResultShareCard,
  ResultShareCard,
  TransectResultShareCard,
} from "@/lib/shareCardParams";
import { CARD, CardFooter, CardShell, DottedGlobe } from "@/lib/shareCards/chrome";

export function ResultDispatchCard({ card }: { card: ResultShareCard }) {
  if (card.mode === "connections") return <ConnectionsDispatch card={card} />;
  if (card.mode === "cousins") return <CousinsDispatch card={card} />;
  if (card.mode === "transect") return <TransectDispatch card={card} />;
  return <DailyDispatch card={card} />;
}

function modeTitle(card: DailyResultShareCard): string {
  if (card.mode === "birds") return `WALLACEA · BIRDS #${card.puzzleNumber}`;
  if (card.mode === "archive") return `WALLACEA · ARCHIVE #${card.puzzleNumber}`;
  return `WALLACEA · DAILY #${card.puzzleNumber}`;
}

function DailyDispatch({ card }: { card: DailyResultShareCard }) {
  return (
    <CardShell>
      <div style={{ display: "flex", position: "absolute", right: "70px", top: "210px", opacity: 0.55 }}>
        <DottedGlobe size={250} />
      </div>
      <HeaderRow kicker={modeTitle(card)} stamp={card.dateLabel || "EXPEDITION DISPATCH"} />
      <div style={{ display: "flex", alignItems: "flex-end", marginTop: "28px" }}>
        <div style={{ display: "flex", fontSize: "92px", color: CARD.brassSoft, lineHeight: 0.9 }}>
          {card.score.toLocaleString("en-US")}
        </div>
        <div style={{ display: "flex", fontSize: "32px", color: CARD.muted, marginLeft: "12px", marginBottom: "10px" }}>
          / {card.maxScore.toLocaleString("en-US")}
        </div>
      </div>
      <div style={{ display: "flex", gap: "10px", marginTop: "18px", flexWrap: "wrap" }}>
        {card.instinct ? <Pill label={`Field Instinct ${card.instinct}`} tone="emerald" /> : null}
        <Pill label={card.rank} tone="brass" />
        {card.streak > 0 ? <Pill label={`${card.streak}-day streak`} tone="muted" /> : null}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "36px" }}>
        {card.rounds.map((round, index) => {
          const tier = distanceTier(round.distanceKm, round.insideRange);
          const color = distanceTierColor(tier);
          return (
            <div
              key={index}
              style={{
                width: "148px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <div
                style={{
                  width: "118px",
                  height: "118px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: "999px",
                  border: `5px solid ${color}`,
                  background: "rgba(10,18,15,0.72)",
                }}
              >
                <div style={{ display: "flex", fontSize: "28px", color: CARD.ink }}>{Math.round(round.percent)}</div>
                <div style={{ display: "flex", fontSize: "14px", color: CARD.muted, fontFamily: "sans-serif" }}>
                  ×{round.multiplier}
                </div>
              </div>
              <div style={{ display: "flex", marginTop: "10px", fontSize: "16px", color: CARD.secondary, fontFamily: "sans-serif" }}>
                {formatShareKm(round.distanceKm)}
              </div>
              <div
                style={{
                  display: "flex",
                  marginTop: "4px",
                  fontSize: "12px",
                  letterSpacing: "0.12em",
                  color,
                  fontFamily: "sans-serif",
                }}
              >
                {tier}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: "12px", marginTop: "32px" }}>
        <SummaryCell label="Closest Pin" value={formatShareKm(card.closestKm)} />
        <SummaryCell label="Median Miss" value={formatShareKm(card.medianKm)} />
        <SummaryCell label="Close Rounds" value={`${card.closeRounds} / 5`} />
      </div>
      <CardFooter host={card.host} stamp="WALLACEA · FIELD ATLAS · Read the planet. Find the life." />
    </CardShell>
  );
}

function ConnectionsDispatch({ card }: { card: ConnectionsResultShareCard }) {
  return (
    <CardShell>
      <HeaderRow kicker={`WALLACEA · CONNECTIONS #${card.puzzleNumber}`} stamp="EXPEDITION DISPATCH" />
      <div style={{ display: "flex", alignItems: "flex-end", marginTop: "28px" }}>
        <div style={{ display: "flex", fontSize: "92px", color: CARD.brassSoft, lineHeight: 0.9 }}>{card.solved}</div>
        <div style={{ display: "flex", fontSize: "32px", color: CARD.muted, marginLeft: "12px", marginBottom: "10px" }}>/ 3</div>
      </div>
      <div style={{ display: "flex", gap: "10px", marginTop: "18px" }}>
        <Pill label={card.won ? "Grid solved" : "Out of guesses"} tone={card.won ? "emerald" : "muted"} />
        <Pill label={`${card.mistakesLeft} mistakes left`} tone="brass" />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "36px" }}>
        {card.rows.map((row, rowIndex) => (
          <div key={rowIndex} style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
            {row.map((tier, tileIndex) => {
              const meta = CONNECTIONS_TIER_META[tier];
              return (
                <div
                  key={`${rowIndex}-${tileIndex}`}
                  style={{
                    width: "156px",
                    height: "72px",
                    display: "flex",
                    borderRadius: "16px",
                    background: meta.amber,
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", marginTop: "28px", color: CARD.secondary, fontSize: "18px", fontFamily: "sans-serif" }}>
        Color tiles only · species stay off the card
      </div>
      <CardFooter host={card.host} stamp="WALLACEA · FIELD ATLAS · Read the planet. Find the life." />
    </CardShell>
  );
}

function CousinsDispatch({ card }: { card: CousinsResultShareCard }) {
  return (
    <CardShell>
      <HeaderRow kicker={`WALLACEA · RELATIVES #${card.puzzleNumber}`} stamp="EXPEDITION DISPATCH" />
      <div style={{ display: "flex", alignItems: "flex-end", marginTop: "28px" }}>
        <div style={{ display: "flex", fontSize: "92px", color: CARD.brassSoft, lineHeight: 0.9 }}>{card.score}</div>
        <div style={{ display: "flex", fontSize: "32px", color: CARD.muted, marginLeft: "12px", marginBottom: "10px" }}>
          / {card.maxScore}
        </div>
      </div>
      <div style={{ display: "flex", gap: "10px", marginTop: "18px" }}>
        <Pill label="Field calls" tone="brass" />
        {card.streak > 0 ? <Pill label={`${card.streak}-day streak`} tone="muted" /> : null}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "48px" }}>
        {card.hits.map((hit, index) => (
          <div key={index} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "140px" }}>
            <div
              style={{
                width: "112px",
                height: "112px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "999px",
                border: `5px solid ${hit ? CARD.emerald : "rgba(143,166,150,0.45)"}`,
                background: hit ? "rgba(76,214,138,0.12)" : "rgba(10,18,15,0.72)",
                color: hit ? CARD.emerald : CARD.muted,
                fontSize: "22px",
                fontFamily: "sans-serif",
              }}
            >
              {hit ? "HIT" : "MISS"}
            </div>
            <div style={{ display: "flex", marginTop: "12px", color: CARD.secondary, fontSize: "16px", fontFamily: "sans-serif" }}>
              Round {index + 1}
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", marginTop: "40px", color: CARD.secondary, fontSize: "18px", fontFamily: "sans-serif" }}>
        Close family or distant lookalikes · answers stay hidden
      </div>
      <CardFooter host={card.host} stamp="WALLACEA · FIELD ATLAS · Read the planet. Find the life." />
    </CardShell>
  );
}

function TransectDispatch({ card }: { card: TransectResultShareCard }) {
  return (
    <CardShell>
      <HeaderRow
        kicker={card.practice ? "WALLACEA · TRANSECT PRACTICE" : `WALLACEA · TRANSECT #${card.puzzleNumber}`}
        stamp="EXPEDITION DISPATCH"
      />
      <div style={{ display: "flex", alignItems: "flex-end", marginTop: "28px" }}>
        <div style={{ display: "flex", fontSize: "92px", color: CARD.brassSoft, lineHeight: 0.9 }}>{card.score}</div>
        <div style={{ display: "flex", fontSize: "32px", color: CARD.muted, marginLeft: "12px", marginBottom: "10px" }}>
          / {card.maxScore}
        </div>
      </div>
      <div style={{ display: "flex", gap: "10px", marginTop: "18px" }}>
        <Pill label={`${card.hits.filter(Boolean).length} zone hits`} tone="emerald" />
        <Pill label="Vertical slice" tone="brass" />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "36px", alignItems: "flex-end" }}>
        {card.scores.map((score, index) => {
          const hit = card.hits[index] ?? false;
          const height = 80 + Math.round((Math.max(0, Math.min(100, score)) / 100) * 180);
          return (
            <div key={index} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "140px" }}>
              <div
                style={{
                  width: "54px",
                  height: "260px",
                  display: "flex",
                  alignItems: "flex-end",
                  borderRadius: "999px",
                  background: "rgba(0,0,0,0.28)",
                  border: "1px solid rgba(217,178,111,0.28)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: "54px",
                    height: `${height}px`,
                    display: "flex",
                    background: hit ? CARD.emerald : CARD.brassSoft,
                  }}
                />
              </div>
              <div style={{ display: "flex", marginTop: "10px", color: CARD.ink, fontSize: "22px" }}>{Math.round(score)}</div>
              <div style={{ display: "flex", marginTop: "4px", color: CARD.muted, fontSize: "13px", fontFamily: "sans-serif" }}>
                {hit ? "ZONE HIT" : `${Math.round(card.deltas[index] ?? 0)} m off`}
              </div>
            </div>
          );
        })}
      </div>
      <CardFooter host={card.host} stamp="WALLACEA · FIELD ATLAS · Read the planet. Find the life." />
    </CardShell>
  );
}

function HeaderRow({ kicker, stamp }: { kicker: string; stamp: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            display: "flex",
            fontSize: "20px",
            letterSpacing: "0.18em",
            color: CARD.brass,
            fontFamily: "sans-serif",
          }}
        >
          {kicker}
        </div>
        <div style={{ display: "flex", marginTop: "8px", fontSize: "15px", color: CARD.muted, fontFamily: "sans-serif" }}>
          {stamp}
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
        DISPATCH
      </div>
    </div>
  );
}

function Pill({ label, tone }: { label: string; tone: "brass" | "emerald" | "muted" }) {
  const color = tone === "emerald" ? CARD.emerald : tone === "brass" ? CARD.brassSoft : CARD.secondary;
  const border = tone === "emerald" ? "rgba(76,214,138,0.45)" : tone === "brass" ? CARD.brass : "rgba(184,199,188,0.35)";
  return (
    <div
      style={{
        display: "flex",
        border: `1px solid ${border}`,
        borderRadius: "999px",
        padding: "8px 14px",
        color,
        fontSize: "18px",
        fontFamily: "sans-serif",
      }}
    >
      {label}
    </div>
  );
}

function SummaryCell({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        background: "rgba(0,0,0,0.22)",
        borderRadius: "16px",
        padding: "14px 16px",
      }}
    >
      <div style={{ display: "flex", fontSize: "13px", letterSpacing: "0.14em", color: CARD.muted, fontFamily: "sans-serif" }}>
        {label.toUpperCase()}
      </div>
      <div style={{ display: "flex", marginTop: "8px", fontSize: "26px", color: CARD.ink }}>{value}</div>
    </div>
  );
}
