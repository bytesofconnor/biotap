import { NextResponse } from "next/server";

export async function GET() {
  if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
    return NextResponse.json({ live: false, avgScore: null, totalPlayers: 0, percentile: null });
  }
  return NextResponse.json({ live: false, avgScore: null, totalPlayers: 0, percentile: null, mode: "convex-ready" });
}
