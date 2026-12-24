import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";
import {
  emptyRankingsResponse,
  parseRankingsQuery,
  utcDateKey,
  type RankingsResponse,
} from "@/domain/rankings";

const getRankingsQuery = makeFunctionReference<
  "query",
  {
    scope: "individuals" | "groups";
    period: "day" | "month" | "all";
    periodKey: string;
    mode: "daily" | "birds";
    sort: "points" | "avg" | "streak";
    playerKey?: string;
    groupId?: string;
    limit: number;
    nowDateKey: string;
  },
  RankingsResponse
>("rankings:getRankings");

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = parseRankingsQuery(url.searchParams);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.reason }, { status: 400 });
  }

  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!convexUrl) {
    return NextResponse.json(emptyRankingsResponse(parsed.query, "convex_unconfigured"));
  }

  try {
    const client = new ConvexHttpClient(convexUrl);
    const payload = await client.query(getRankingsQuery, {
      scope: parsed.query.scope,
      period: parsed.query.period,
      periodKey: parsed.query.periodKey,
      mode: parsed.query.mode,
      sort: parsed.query.sort,
      playerKey: parsed.query.playerKey ?? undefined,
      groupId: parsed.query.groupId ?? undefined,
      limit: parsed.query.limit,
      nowDateKey: utcDateKey(),
    });
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(emptyRankingsResponse(parsed.query, "convex_unreachable"));
  }
}
