import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";
import { SPECIES_STATS_BATCH_CAP } from "@/domain/speciesStats";

const SPECIES_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function cleanSpeciesId(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const cleaned = value.trim();
  if (cleaned.length < 1 || cleaned.length > 80 || !SPECIES_ID_PATTERN.test(cleaned)) return undefined;
  return cleaned;
}

const getSpeciesStatsQuery = makeFunctionReference<
  "query",
  { speciesId?: string; speciesIds?: string[] },
  {
    live: boolean;
    stats: Array<{
      speciesId: string;
      timesGuessed: number;
      avgDistanceKm: number | null;
      exactRate: number | null;
      instinctRate: number | null;
      ready: boolean;
    }>;
  }
>("speciesStats:getSpeciesStats");

const UNCONFIGURED = { live: false, stats: [], reason: "convex_unconfigured" } as const;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const speciesId = cleanSpeciesId(url.searchParams.get("speciesId") ?? undefined);
  const speciesIds = (url.searchParams.get("speciesIds") ?? "")
    .split(",")
    .map((value) => cleanSpeciesId(value))
    .filter((value): value is string => Boolean(value))
    .slice(0, SPECIES_STATS_BATCH_CAP);

  if (!speciesId && speciesIds.length === 0) {
    return NextResponse.json({ error: "species_required" }, { status: 400 });
  }

  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!convexUrl) {
    return NextResponse.json(UNCONFIGURED);
  }

  try {
    const client = new ConvexHttpClient(convexUrl);
    const result = await client.query(getSpeciesStatsQuery, {
      speciesId,
      speciesIds: speciesIds.length > 0 ? speciesIds : undefined,
    });
    return NextResponse.json({ live: result.live, stats: result.stats, reason: null });
  } catch {
    return NextResponse.json({ live: false, stats: [], reason: "convex_unreachable" });
  }
}
