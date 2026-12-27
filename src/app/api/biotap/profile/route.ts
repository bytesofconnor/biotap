import { NextResponse } from "next/server";
import { createConvexServerClient } from "@/lib/convexServer";
import { makeFunctionReference } from "convex/server";
import { parsePlayerKey } from "@/domain/playerKey";

type RemoteProfile = {
  playerKey: string;
  displayName: string;
  bio: string;
  homeRealm: string;
  favoriteTaxon: string;
  avatarEmblem: string;
  avatarColor: string;
  avatarMode: string;
  signatureSpeciesId: string;
  updatedAt: string;
};

const getPlayerProfile = makeFunctionReference<"query", { playerKey: string }, RemoteProfile | null>(
  "playerProfiles:getPlayerProfile",
);

const updatePlayerProfile = makeFunctionReference<
  "mutation",
  {
    playerKey: string;
    displayName?: string;
    bio?: string;
    homeRealm?: string;
    favoriteTaxon?: string;
    avatarEmblem?: string;
    avatarColor?: string;
    avatarMode?: string;
    signatureSpeciesId?: string;
  },
  RemoteProfile
>("playerProfiles:updatePlayerProfile");

const deletePlayerProfile = makeFunctionReference<
  "mutation",
  { playerKey: string },
  { leftGroups: number; archivedGroups: number }
>("playerProfiles:deletePlayerProfile");

function convexUrl(): string | undefined {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL?.trim();
  return url ? url : undefined;
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export async function GET(request: Request) {
  const playerKey = parsePlayerKey(new URL(request.url).searchParams.get("playerKey"));
  if (!playerKey) {
    return NextResponse.json({ ok: false, error: "A field notebook key is required." }, { status: 400 });
  }
  const url = convexUrl();
  if (!url) return NextResponse.json({ ok: true, mode: "local", profile: null });
  try {
    const client = await createConvexServerClient(url);
    const profile = await client.query(getPlayerProfile, { playerKey });
    return NextResponse.json({ ok: true, mode: "convex", profile });
  } catch {
    return NextResponse.json({ ok: false, error: "Profile sync unavailable" }, { status: 503 });
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid profile payload" }, { status: 400 });
  }
  const playerKey = parsePlayerKey(body.playerKey);
  if (!playerKey) {
    return NextResponse.json({ ok: false, error: "A field notebook key is required." }, { status: 400 });
  }
  const url = convexUrl();
  if (!url) return NextResponse.json({ ok: true, mode: "local" });
  try {
    const client = await createConvexServerClient(url);
    const profile = await client.mutation(updatePlayerProfile, {
      playerKey,
      displayName: asString(body.displayName),
      bio: asString(body.bio),
      homeRealm: asString(body.homeRealm),
      favoriteTaxon: asString(body.favoriteTaxon),
      avatarEmblem: asString(body.avatarEmblem),
      avatarColor: asString(body.avatarColor),
      avatarMode: asString(body.avatarMode),
      signatureSpeciesId: asString(body.signatureSpeciesId),
    });
    return NextResponse.json({ ok: true, mode: "convex", profile });
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "Could not save this Field Dossier.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid profile payload" }, { status: 400 });
  }
  const playerKey = parsePlayerKey(body.playerKey);
  if (!playerKey) {
    return NextResponse.json({ ok: false, error: "A field notebook key is required." }, { status: 400 });
  }
  const url = convexUrl();
  if (!url) return NextResponse.json({ ok: true, mode: "local" });
  try {
    const client = await createConvexServerClient(url);
    const result = await client.mutation(deletePlayerProfile, { playerKey });
    return NextResponse.json({ ok: true, mode: "convex", ...result });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not delete this Field Dossier." }, { status: 503 });
  }
}
