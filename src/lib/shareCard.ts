import { DAILY_MULTIPLIERS } from "@/domain/scoring";
import { LIVE_SITE_HOST, resolvePublicSiteHost } from "@/lib/siteUrl";

export type ShareCardFormat = "portrait" | "landscape";

export type ShareCardSummary = {
  puzzleNumber: number;
  score: number;
  maxScore: number;
  streak: number;
  rankTitle: string;
  roundPercents: number[];
};

export function defaultShareFormat(viewportWidth: number): ShareCardFormat {
  return viewportWidth < 768 ? "portrait" : "landscape";
}

export function shareCardSize(format: ShareCardFormat): { width: number; height: number } {
  return format === "portrait" ? { width: 1080, height: 1350 } : { width: 1200, height: 630 };
}

function drawContours(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.save();
  ctx.strokeStyle = "rgba(230, 168, 76, 0.08)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    const y = 80 + i * (height / 10);
    ctx.moveTo(0, y);
    for (let x = 0; x <= width; x += 24) {
      ctx.lineTo(x, y + Math.sin((x + i * 40) / 70) * 16);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawGlobe(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  const gradient = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, radius * 0.2, x, y, radius);
  gradient.addColorStop(0, "#1d4a5c");
  gradient.addColorStop(1, "#07141c");
  ctx.beginPath();
  ctx.fillStyle = gradient;
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(95, 168, 230, 0.7)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y, radius * 0.42, radius, 0, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(95, 168, 230, 0.28)";
  ctx.stroke();
}

export async function renderShareCardPng(
  summary: ShareCardSummary,
  format: ShareCardFormat,
): Promise<Blob> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }
  const { width, height } = shareCardSize(format);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  ctx.fillStyle = "#0a120e";
  ctx.fillRect(0, 0, width, height);
  drawContours(ctx, width, height);

  const portrait = format === "portrait";
  ctx.fillStyle = "#e6a84c";
  ctx.font = "600 28px 'IBM Plex Sans', sans-serif";
  ctx.fillText(`WALLACEA DAILY #${summary.puzzleNumber}`, portrait ? 72 : 64, portrait ? 96 : 78);

  ctx.fillStyle = "#f4efe4";
  ctx.font = `600 ${portrait ? 92 : 78}px Fraunces, serif`;
  ctx.fillText(`${summary.score.toLocaleString("en-US")} out of ${summary.maxScore.toLocaleString("en-US")}`, portrait ? 72 : 64, portrait ? 210 : 176);

  const pillX = portrait ? 72 : 64;
  const pillY = portrait ? 250 : 210;
  ctx.fillStyle = "#e6a84c";
  roundRect(ctx, pillX, pillY, 280, 52, 26);
  ctx.fill();
  ctx.fillStyle = "#1a1408";
  ctx.font = "600 24px 'IBM Plex Sans', sans-serif";
  ctx.fillText(summary.rankTitle, pillX + 24, pillY + 34);

  ctx.fillStyle = "#d5e0da";
  ctx.font = "500 24px 'IBM Plex Sans', sans-serif";
  ctx.fillText(`Streak ${summary.streak}`, portrait ? 372 : 364, pillY + 34);

  drawGlobe(ctx, portrait ? 860 : 1040, portrait ? 250 : 168, portrait ? 118 : 86);

  const barTop = portrait ? 420 : 300;
  const barWidth = portrait ? 936 : 700;
  summary.roundPercents.slice(0, 5).forEach((percent, index) => {
    const y = barTop + index * (portrait ? 130 : 52);
    const multiplier = DAILY_MULTIPLIERS[index] ?? 1;
    ctx.fillStyle = "#c5d2cb";
    ctx.font = "500 22px 'IBM Plex Sans', sans-serif";
    ctx.fillText(`R${index + 1} · ×${multiplier}`, portrait ? 72 : 64, y);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    roundRect(ctx, portrait ? 72 : 220, y + 16, barWidth, portrait ? 28 : 18, 12);
    ctx.fill();
    ctx.fillStyle = percent >= 80 ? "#4ad691" : percent >= 40 ? "#e6a84c" : "#c47a3a";
    roundRect(
      ctx,
      portrait ? 72 : 220,
      y + 16,
      Math.max(12, (barWidth * Math.max(0, Math.min(100, percent))) / 100),
      portrait ? 28 : 18,
      12,
    );
    ctx.fill();
  });

  ctx.fillStyle = "#9aaba3";
  ctx.font = "500 22px 'IBM Plex Sans', sans-serif";
  const host = typeof window === "undefined" ? LIVE_SITE_HOST : resolvePublicSiteHost(window.location.origin);
  ctx.fillText(`Read the planet. Find the life. · ${host}`, portrait ? 72 : 64, height - 64);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("PNG export failed");
  // A failed/blank canvas export is tiny; refuse it so Save image never downloads an empty card.
  if (blob.size < 8_000) throw new Error("PNG export was blank");
  return blob;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

export function downloadShareCard(blob: Blob, filename = "wallacea-score-card.png"): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
