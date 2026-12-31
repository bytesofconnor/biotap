import { ImageResponse } from "next/og";
import { STRAIT_MARK_SVG } from "@/components/art/straitMark";
import { parseOgSearchParams } from "@/lib/og";
import { originFromRequest, resolvePublicSiteHost } from "@/lib/siteUrl";

const STRAIT_MARK_SRC = `data:image/svg+xml;base64,${Buffer.from(STRAIT_MARK_SVG).toString("base64")}`;

export const runtime = "nodejs";

export async function GET(request: Request) {
  const preview = parseOgSearchParams(new URL(request.url).searchParams);
  const host = resolvePublicSiteHost(originFromRequest(request));

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#00000f",
          color: "#f4efe4",
          padding: "64px",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={STRAIT_MARK_SRC} width={72} height={72} alt="" />
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: "28px", letterSpacing: "0.14em", color: "#f0b35a" }}>WALLACEA</div>
              <div style={{ fontSize: "22px", color: "#c5d2cb" }}>Modern Field Atlas</div>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              background: "#123528",
              color: "#4ad691",
              border: "1px solid #4ad691",
              borderRadius: "999px",
              padding: "10px 22px",
              fontSize: "22px",
              letterSpacing: "0.12em",
            }}
          >
            {preview.badge}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ fontSize: "72px", lineHeight: 1.05 }}>{preview.title}</div>
          <div style={{ fontSize: "32px", color: "#d5e0da" }}>{preview.subtitle}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ fontSize: "24px", color: "#f0b35a" }}>{host}</div>
          {preview.scoreLabel ? (
            <div style={{ fontSize: "56px", color: "#4ad691" }}>{preview.scoreLabel}</div>
          ) : (
            <div style={{ fontSize: "24px", color: "#9aaba3" }}>Play Today&apos;s 5</div>
          )}
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
