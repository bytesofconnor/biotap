import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";
import { createConvexServerClient } from "@/lib/convexServer";
import {
  parseAtlasWritePayload,
  parsePlayerKey,
  type AtlasRemoteEntry,
  type AtlasRemoteMode,
} from "@/lib/atlasRemote";

const upsertEntry = makeFunctionReference<
  "mutation",
  {
    playerKey: string;
    speciesId: string;
    discoveredAt: string;
    bestPercent: number;
    bestPoints: number;
    timesSeen: number;
    lastMode: AtlasRemoteMode;
  },
  string
>("atlas:upsertEntry");

const listByPlayer = makeFunctionReference<
  "query",
  { playerKey: string },
  Array<{
    speciesId: string;
    discoveredAt: string;
    bestPercent: number;
    bestPoints: number;
    timesSeen: number;
    lastMode: AtlasRemoteMode;
  }>
>("atlas:listByPlayer");

function convexUrl(): string | undefined {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL?.trim();
  return url ? url : undefined;
}

function localWrite() {
  return NextResponse.json({ ok: true, mode: "local" });
}

function localRead() {
  return NextResponse.json({ ok: true, mode: "local", entries: [] });
}

function invalidPayload() {
  return NextResponse.json({ ok: false, error: "Invalid atlas payload" }, { status: 400 });
}

function unavailable() {
  return NextResponse.json({ ok: false, error: "Atlas sync unavailable" }, { status: 503 });
}

function toPublicEntry(row: {
  speciesId: string;
  discoveredAt: string;
  bestPercent: number;
  bestPoints: number;
  timesSeen: number;
  lastMode: AtlasRemoteMode;
}): AtlasRemoteEntry {
  return {
    speciesId: row.speciesId,
    discoveredAt: row.discoveredAt,
    bestPercent: row.bestPercent,
    bestPoints: row.bestPoints,
    timesSeen: row.timesSeen,
    lastMode: row.lastMode,
  };
}

export async function GET(request: Request) {
  const url = convexUrl();
  if (!url) return localRead();

  const playerKey = parsePlayerKey(new URL(request.url).searchParams.get("playerKey"));
  if (!playerKey) return invalidPayload();

  try {
    const client = new ConvexHttpClient(url);
    const rows = await client.query(listByPlayer, { playerKey });
    return NextResponse.json({
      ok: true,
      mode: "convex",
      entries: rows.map(toPublicEntry),
    });
  } catch {
    return unavailable();
  }
}

export async function POST(request: Request) {
  const url = convexUrl();
  if (!url) return localWrite();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return invalidPayload();
  }

  const payload = parseAtlasWritePayload(body);
  if (!payload) return invalidPayload();

  try {
    const client = await createConvexServerClient(url);
    await client.mutation(upsertEntry, {
      playerKey: payload.playerKey,
      speciesId: payload.entry.speciesId,
      discoveredAt: payload.entry.discoveredAt,
      bestPercent: payload.entry.bestPercent,
      bestPoints: payload.entry.bestPoints,
      timesSeen: payload.entry.timesSeen,
      lastMode: payload.entry.lastMode,
    });
    return NextResponse.json({ ok: true, mode: "convex" });
  } catch {
    return unavailable();
  }
}
