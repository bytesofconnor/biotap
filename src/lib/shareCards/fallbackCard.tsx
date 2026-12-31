import { CardFooter, CardShell, CARD } from "@/lib/shareCards/chrome";

export function FallbackShareCard({ host, title }: { host: string; title: string }) {
  return (
    <CardShell>
      <div style={{ display: "flex", flexDirection: "column", marginTop: "180px", alignItems: "center" }}>
        <div style={{ display: "flex", fontSize: "18px", letterSpacing: "0.24em", color: CARD.brass, fontFamily: "sans-serif" }}>
          WALLACEA
        </div>
        <div style={{ display: "flex", marginTop: "18px", fontSize: "48px", color: CARD.ink }}>{title}</div>
        <div style={{ display: "flex", marginTop: "16px", fontSize: "22px", color: CARD.secondary, fontFamily: "sans-serif" }}>
          Read the planet. Find the life.
        </div>
      </div>
      <CardFooter host={host} stamp="WALLACEA · FIELD ATLAS" />
    </CardShell>
  );
}
