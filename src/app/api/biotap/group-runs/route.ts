import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";
import { isValidDateKey } from "@/domain/rankings";

const groupRunsQuery = makeFunctionReference<
  "query",
  {
    groupId: string;
    dateKey: string;
    mode: "daily" | "birds";
    roundIndex: number;
    viewerHasRevealed: boolean;
  },
  Array<{ id: string; displayName: string; lng: number; lat: number; distanceKm: number }>
>("groupRuns:groupRuns");

const GROUP_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const revealed = url.searchParams.get("revealed") === "1";
  if (!revealed) {
    return NextResponse.json({ live: false, pins: [] });
  }

  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  const groupId = url.searchParams.get("groupId")?.trim() ?? "";
  const dateKey = url.searchParams.get("dateKey") ?? "";
  const roundIndex = Number(url.searchParams.get("roundIndex") ?? "0");
  if (!convexUrl || !GROUP_ID_RE.test(groupId) || !isValidDateKey(dateKey) || !Number.isInteger(roundIndex) || roundIndex < 0 || roundIndex > 4) {
    return NextResponse.json({ live: false, pins: [] });
  }

  try {
    const client = new ConvexHttpClient(convexUrl);
    const pins = await client.query(groupRunsQuery, {
      groupId,
      dateKey,
      mode: url.searchParams.get("mode") === "birds" ? "birds" : "daily",
      roundIndex,
      viewerHasRevealed: true,
    });
    return NextResponse.json({ live: true, pins });
  } catch {
    return NextResponse.json({ live: false, pins: [] });
  }
}
