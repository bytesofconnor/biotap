import { NextResponse } from "next/server";
import { makeFunctionReference } from "convex/server";
import { validateOfficialRun } from "@/domain/rankings";
import type { RunResult } from "@/domain/types";
import { createConvexServerClient } from "@/lib/convexServer";

const submitOfficialDailyRun = makeFunctionReference<
  "mutation",
  {
    playerKey: string;
    displayName?: string;
    guestId?: string;
    dateKey: string;
    mode: "daily" | "birds";
    totalScore: number;
    roundScores: number[];
    roundGuesses?: Array<{
      lng: number;
      lat: number;
      distanceKm: number;
      speciesId?: string;
      points?: number;
      percent?: number;
      insideRange?: boolean;
      instinctCorrect?: boolean;
      whyHereOutcome?: "correct" | "wrong" | "skipped";
    }>;
    completedAt: string;
    source: "official" | "archive";
  },
  { ok: boolean; reason: string | null; firstFinish: boolean; runId: string | null }
>("rankings:submitOfficialDailyRun");

function asRun(value: unknown): RunResult | null {
  if (!value || typeof value !== "object") return null;
  const run = value as Partial<RunResult>;
  if (typeof run.date !== "string" || typeof run.mode !== "string") return null;
  if (typeof run.totalScore !== "number" || !Array.isArray(run.guesses)) return null;
  return run as RunResult;
}

export async function POST(request: Request) {
  let body: { playerKey?: string; displayName?: string; run?: unknown } = {};
  try {
    body = (await request.json()) as { playerKey?: string; displayName?: string; run?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
    return NextResponse.json({ ok: true, mode: "local" });
  }

  const run = asRun(body.run);
  if (!run) {
    return NextResponse.json({ ok: true, mode: "convex-ready", received: false });
  }

  const rankingMode = run.mode === "birds" ? "birds" : run.mode === "daily" || run.mode === "archive" ? "daily" : null;
  if (!rankingMode) {
    return NextResponse.json({ ok: true, mode: "convex-ready", received: true, ranked: false });
  }

  const source = run.mode === "archive" ? "archive" : "official";
  const roundScores = run.guesses.map((guess) => guess.points);
  const roundGuesses = run.guesses.map((guess) => ({
    lng: guess.tap.lng,
    lat: guess.tap.lat,
    distanceKm: guess.distanceKm,
    speciesId: guess.speciesId,
    points: guess.points,
    percent: guess.percent,
    insideRange: guess.insideRange,
    instinctCorrect:
      guess.whyHereOutcome === "correct" ? true : guess.whyHereOutcome === "wrong" ? false : undefined,
    whyHereOutcome: guess.whyHereOutcome,
  }));
  const validation = validateOfficialRun({
    dateKey: run.date,
    mode: source === "archive" ? "archive" : rankingMode,
    totalScore: run.totalScore,
    roundScores,
    roundGuesses,
    completedAt: run.completedAt,
    source,
  });
  if (!validation.ok) {
    return NextResponse.json({ ok: false, mode: "convex-ready", error: validation.reason }, { status: 400 });
  }

  const playerKey = typeof body.playerKey === "string" ? body.playerKey.trim() : "";
  if (!playerKey) {
    return NextResponse.json({ ok: false, mode: "convex-ready", error: "player_key_required" }, { status: 400 });
  }

  try {
    const client = await createConvexServerClient(process.env.NEXT_PUBLIC_CONVEX_URL);
    const result = await client.mutation(submitOfficialDailyRun, {
      playerKey,
      displayName: typeof body.displayName === "string" ? body.displayName : undefined,
      guestId: playerKey,
      dateKey: run.date,
      mode: rankingMode,
      totalScore: run.totalScore,
      roundScores,
      roundGuesses,
      completedAt: run.completedAt,
      source,
    });
    return NextResponse.json({
      ok: result.ok,
      mode: "convex-ready",
      received: true,
      ranked: source === "official" && result.firstFinish,
      firstFinish: result.firstFinish,
      reason: result.reason,
    });
  } catch {
    return NextResponse.json({ ok: true, mode: "convex-ready", received: true, ranked: false, reason: "convex_unreachable" });
  }
}
