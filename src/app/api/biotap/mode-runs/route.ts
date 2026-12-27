import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";
import { createConvexServerClient } from "@/lib/convexServer";
import { isModeRunMode, validateModeRun, type ModeRunMode } from "@/domain/modeRuns";
import { parsePlayerKey } from "@/domain/playerKey";
import { isValidDateKey, utcDateKey } from "@/domain/rankings";

const submitModeRun = makeFunctionReference<
  "mutation",
  {
    mode: ModeRunMode;
    playerKey: string;
    dateKey: string;
    score: number;
    maxScore: number;
    perfectCount: number;
    mistakes: number;
    detailJson?: string;
    completedAt: string;
  },
  { ok: boolean; reason: string | null; firstFinish: boolean }
>("modeRuns:submitModeRun");

const getModeDailyStanding = makeFunctionReference<
  "query",
  { mode: ModeRunMode; dateKey: string; score?: number },
  {
    live: boolean;
    totalPlayers: number;
    avgScore: number | null;
    perfectPlayers: number;
    percentile: number | null;
    betterThanCopy: string | null;
  }
>("modeRuns:getModeDailyStanding");

const listModeRunsByPlayer = makeFunctionReference<
  "query",
  { playerKey: string; mode?: ModeRunMode },
  Array<{
    mode: ModeRunMode;
    dateKey: string;
    score: number;
    maxScore: number;
    perfectCount: number;
    mistakes: number;
    completedAt: string;
  }>
>("modeRuns:listModeRunsByPlayer");

const UNCONFIGURED_STANDING = {
  live: false,
  totalPlayers: 0,
  avgScore: null,
  perfectPlayers: 0,
  percentile: null,
  betterThanCopy: null,
  reason: "convex_unconfigured",
} as const;

function convexUrl(): string | undefined {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL?.trim();
  return url ? url : undefined;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const history = url.searchParams.get("history") === "1";
  const modeParam = url.searchParams.get("mode");
  const mode = modeParam && isModeRunMode(modeParam) ? modeParam : null;
  const playerKey = parsePlayerKey(url.searchParams.get("playerKey"));

  if (history) {
    if (!playerKey) return NextResponse.json({ error: "player_key_required" }, { status: 400 });
    if (!convexUrl()) return NextResponse.json({ live: false, runs: [], reason: "convex_unconfigured" });
    try {
      const client = new ConvexHttpClient(convexUrl()!);
      const runs = await client.query(listModeRunsByPlayer, { playerKey, mode: mode ?? undefined });
      return NextResponse.json({ live: true, runs, reason: null });
    } catch {
      return NextResponse.json({ live: false, runs: [], reason: "convex_unreachable" });
    }
  }

  if (!mode) return NextResponse.json({ error: "invalid_mode" }, { status: 400 });
  const dateKey = url.searchParams.get("dateKey") ?? utcDateKey();
  if (!isValidDateKey(dateKey)) return NextResponse.json({ error: "invalid_date" }, { status: 400 });

  let score: number | undefined;
  const scoreParam = url.searchParams.get("score");
  if (scoreParam != null && scoreParam !== "") {
    const parsed = Number(scoreParam);
    if (!Number.isFinite(parsed)) return NextResponse.json({ error: "invalid_score" }, { status: 400 });
    score = parsed;
  }

  if (!convexUrl()) return NextResponse.json(UNCONFIGURED_STANDING);

  try {
    const client = new ConvexHttpClient(convexUrl()!);
    const standing = await client.query(getModeDailyStanding, { mode, dateKey, score });
    return NextResponse.json({ ...standing, reason: standing.live ? null : "no_sample" });
  } catch {
    return NextResponse.json({
      live: false,
      totalPlayers: 0,
      avgScore: null,
      perfectPlayers: 0,
      percentile: null,
      betterThanCopy: null,
      reason: "convex_unreachable",
    });
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  if (!convexUrl()) {
    return NextResponse.json({ ok: true, mode: "local" });
  }

  const mode = typeof body.mode === "string" && isModeRunMode(body.mode) ? body.mode : null;
  const playerKey = parsePlayerKey(body.playerKey) ?? "";
  const dateKey = typeof body.dateKey === "string" ? body.dateKey : "";
  const score = typeof body.score === "number" ? body.score : Number.NaN;
  const maxScore = typeof body.maxScore === "number" ? body.maxScore : Number.NaN;
  const perfectCount = typeof body.perfectCount === "number" ? body.perfectCount : Number.NaN;
  const mistakes = typeof body.mistakes === "number" ? body.mistakes : Number.NaN;
  const completedAt = typeof body.completedAt === "string" ? body.completedAt : "";
  const detailJson = typeof body.detailJson === "string" ? body.detailJson : undefined;

  if (!mode) return NextResponse.json({ ok: false, error: "mode_invalid" }, { status: 400 });
  const validation = validateModeRun({
    mode,
    playerKey,
    dateKey,
    score,
    maxScore,
    perfectCount,
    mistakes,
    detailJson,
    completedAt,
  });
  if (!validation.ok) {
    return NextResponse.json({ ok: false, error: validation.reason }, { status: 400 });
  }

  try {
    const client = await createConvexServerClient(convexUrl()!);
    const result = await client.mutation(submitModeRun, {
      mode,
      playerKey,
      dateKey,
      score,
      maxScore,
      perfectCount,
      mistakes,
      detailJson,
      completedAt,
    });
    return NextResponse.json({
      ok: result.ok,
      mode: "convex-ready",
      firstFinish: result.firstFinish,
      reason: result.reason,
    });
  } catch {
    return NextResponse.json(
      { ok: false, mode: "convex-ready", received: true, reason: "convex_unreachable" },
      { status: 503 },
    );
  }
}
