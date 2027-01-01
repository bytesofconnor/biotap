import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";
import { isValidDateKey, utcDateKey } from "@/domain/rankings";

const getDailyStandingQuery = makeFunctionReference<
  "query",
  { dateKey: string; mode: "daily" | "birds"; score?: number },
  {
    live: boolean;
    avgScore: number | null;
    totalPlayers: number;
    percentile: number | null;
    betterThanCopy: string | null;
    histogramBuckets?: number[];
  }
>("rankings:getDailyStanding");

const UNCONFIGURED = {
  live: false,
  avgScore: null,
  totalPlayers: 0,
  percentile: null,
  histogramBuckets: [] as number[],
  reason: "convex_unconfigured",
} as const;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const dateKeyParam = url.searchParams.get("dateKey") ?? utcDateKey();
  const modeParam = url.searchParams.get("mode");
  const scoreParam = url.searchParams.get("score");
  const mode = modeParam === "birds" ? "birds" : modeParam == null || modeParam === "" || modeParam === "daily" ? "daily" : null;

  if (!isValidDateKey(dateKeyParam) || mode == null) {
    return NextResponse.json({ error: "invalid_query" }, { status: 400 });
  }

  let score: number | undefined;
  if (scoreParam != null && scoreParam !== "") {
    const parsed = Number(scoreParam);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1000) {
      return NextResponse.json({ error: "invalid_score" }, { status: 400 });
    }
    score = parsed;
  }

  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!convexUrl) {
    return NextResponse.json(UNCONFIGURED);
  }

  try {
    const client = new ConvexHttpClient(convexUrl);
    const standing = await client.query(getDailyStandingQuery, {
      dateKey: dateKeyParam,
      mode,
      score,
    });
    return NextResponse.json({
      live: standing.live,
      avgScore: standing.avgScore,
      totalPlayers: standing.totalPlayers,
      percentile: standing.percentile,
      betterThanCopy: standing.betterThanCopy,
      histogramBuckets: Array.isArray(standing.histogramBuckets) ? standing.histogramBuckets : [],
      reason: standing.live ? null : "no_sample",
    });
  } catch {
    return NextResponse.json({
      live: false,
      avgScore: null,
      totalPlayers: 0,
      percentile: null,
      histogramBuckets: [],
      reason: "convex_unreachable",
    });
  }
}
