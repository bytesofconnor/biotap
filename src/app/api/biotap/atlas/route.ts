import { NextResponse } from "next/server";

export async function POST(request: Request) {
  if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
    return NextResponse.json({ ok: true, mode: "local" });
  }
  const body = await request.json();
  return NextResponse.json({ ok: true, mode: "convex-ready", received: Boolean(body?.entry) });
}
