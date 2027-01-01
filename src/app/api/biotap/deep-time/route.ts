import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";
import { createConvexServerClient } from "@/lib/convexServer";
import { validateDeepTimeRun } from "@/domain/deepTime";
import { parsePlayerKey } from "@/domain/playerKey";

const submitRun = makeFunctionReference<
  "mutation",
  {
    playerKey: string;
    dateKey: string;
    score: number;
    maxScore: number;
    speciesIds: string[];
    detailJson?: string;
    completedAt: string;
  },
  { ok: boolean; reason: string | null; firstFinish: boolean }
>("deepTime:submitRun");

const getPuzzle = makeFunctionReference<
  "query",
  { date: string },
  { date: string; puzzleNumber: number; speciesIds: string[] } | null
>("deepTime:getPuzzle");

function convexUrl(): string | undefined {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL?.trim();
  return url ? url : undefined;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const date = url.searchParams.get("date") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  }
  if (!convexUrl()) return NextResponse.json({ live: false, puzzle: null, reason: "convex_unconfigured" });
  try {
    const client = new ConvexHttpClient(convexUrl()!);
    const puzzle = await client.query(getPuzzle, { date });
    return NextResponse.json({ live: true, puzzle, reason: null });
  } catch {
    return NextResponse.json({ live: false, puzzle: null, reason: "convex_unreachable" });
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }
  if (!convexUrl()) return NextResponse.json({ ok: true, mode: "local" });

  const playerKey = parsePlayerKey(typeof body.playerKey === "string" ? body.playerKey : "") ?? "";
  const dateKey = typeof body.dateKey === "string" ? body.dateKey : "";
  const score = typeof body.score === "number" ? body.score : Number.NaN;
  const maxScore = typeof body.maxScore === "number" ? body.maxScore : Number.NaN;
  const speciesIds = Array.isArray(body.speciesIds)
    ? body.speciesIds.filter((id): id is string => typeof id === "string")
    : [];
  const completedAt = typeof body.completedAt === "string" ? body.completedAt : "";
  const detailJson = typeof body.detailJson === "string" ? body.detailJson : undefined;
  const validation = validateDeepTimeRun({ playerKey, dateKey, score, maxScore, speciesIds, completedAt });
  if (!validation.ok) return NextResponse.json({ ok: false, error: validation.reason }, { status: 400 });

  try {
    const client = await createConvexServerClient(convexUrl()!);
    const result = await client.mutation(submitRun, {
      playerKey,
      dateKey,
      score,
      maxScore,
      speciesIds,
      detailJson,
      completedAt,
    });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ ok: false, error: "convex_unreachable" }, { status: 502 });
  }
}
