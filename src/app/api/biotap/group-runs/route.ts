import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";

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

export async function GET(request: Request) {
  const url = new URL(request.url);
  const revealed = url.searchParams.get("revealed") === "1";
  if (!revealed) {
    return NextResponse.json({ live: false, pins: [] });
  }

  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  const groupId = url.searchParams.get("groupId");
  if (!convexUrl || !groupId) {
    return NextResponse.json({ live: false, pins: [] });
  }

  try {
    const client = new ConvexHttpClient(convexUrl);
    const pins = await client.query(groupRunsQuery, {
      groupId,
      dateKey: url.searchParams.get("dateKey") ?? "",
      mode: url.searchParams.get("mode") === "birds" ? "birds" : "daily",
      roundIndex: Number(url.searchParams.get("roundIndex") ?? "0"),
      viewerHasRevealed: true,
    });
    return NextResponse.json({ live: true, pins });
  } catch {
    return NextResponse.json({ live: false, pins: [] });
  }
}
