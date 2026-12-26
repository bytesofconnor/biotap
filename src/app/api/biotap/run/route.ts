import { NextResponse } from "next/server";
import { makeFunctionReference } from "convex/server";
import { parsePlayerKey } from "@/domain/playerKey";
import { validateOfficialRun } from "@/domain/rankings";
import type { RunResult } from "@/domain/types";
import { createConvexServerClient } from "@/lib/convexServer";

const MAX_BODY_BYTES = 32_768;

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
  if (typeof run.totalScore !== "number" || !Number.isFinite(run.totalScore) || !Array.isArray(run.guesses)) return null;
  if (typeof run.completedAt !== "string") return null;
  for (const guess of run.guesses) {
    if (!guess || typeof guess !== "object") return null;
    const tap = guess.tap;
    if (!tap || typeof tap.lat !== "number" || typeof tap.lng !== "number") return null;
    if (typeof guess.points !== "number" || typeof guess.distanceKm !== "number") return null;
  }
  return run as RunResult;
}

export async function POST(request: Request) {
  const lengthHeader = request.headers.get("content-length");
  if (lengthHeader && Number(lengthHeader) > MAX_BODY_BYTES) {
    return NextResponse.json({ ok: false, error: "payload_too_large" }, { status: 413 });
  }

  let body: { playerKey?: string; displayName?: string; run?: unknown } = {};
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return NextResponse.json({ ok: false, error: "payload_too_large" }, { status: 413 });
    }
    body = JSON.parse(raw) as { playerKey?: string; displayName?: string; run?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
    return NextResponse.json({ ok: true, mode: "local" });
  }

  const run = asRun(body.run);
  if (!run) {
    return NextResponse.json({ ok: false, mode: "convex-ready", error: "invalid_run" }, { status: 400 });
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

  const playerKey = parsePlayerKey(body.playerKey);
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
