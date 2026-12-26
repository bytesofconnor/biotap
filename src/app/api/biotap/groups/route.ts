import { NextResponse } from "next/server";
import { makeFunctionReference } from "convex/server";
import { createConvexServerClient } from "@/lib/convexServer";
import { parsePlayerKey } from "@/domain/playerKey";
import { isValidInviteCode, normalizeInviteCode } from "@/domain/groups";
import { isValidDateKey } from "@/domain/rankings";

type RemoteGroup = {
  groupId: string;
  name: string;
  inviteCode: string;
  description: string;
  emblem: string;
  ownerPlayerKey: string;
  maxMembers: number;
  createdAt: string;
  updatedAt: string | null;
  archivedAt: string | null;
  members: Array<{
    playerKey: string;
    displayName: string;
    role: "owner" | "member";
    joinedAt: string;
    avatarEmblem: string | null;
    avatarColor: string | null;
    score: number | null;
  }>;
};

const listPlayerGroups = makeFunctionReference<
  "query",
  { playerKey: string; dateKey?: string },
  RemoteGroup[]
>("groups:listPlayerGroups");

const getPlayerGroup = makeFunctionReference<
  "query",
  { inviteCode: string; dateKey?: string },
  RemoteGroup | null
>("groups:getPlayerGroup");

const createPlayerGroup = makeFunctionReference<
  "mutation",
  {
    playerKey: string;
    displayName: string;
    name: string;
    description?: string;
    emblem?: string;
    avatarEmblem?: string;
    avatarColor?: string;
  },
  { groupId: string; inviteCode: string }
>("groups:createPlayerGroup");

const joinPlayerGroup = makeFunctionReference<
  "mutation",
  {
    inviteCode: string;
    playerKey: string;
    displayName: string;
    avatarEmblem?: string;
    avatarColor?: string;
  },
  { groupId: string; inviteCode: string; alreadyMember: boolean }
>("groups:joinPlayerGroup");

const leavePlayerGroup = makeFunctionReference<
  "mutation",
  { inviteCode: string; playerKey: string },
  { archived: boolean }
>("groups:leavePlayerGroup");

const updatePlayerGroup = makeFunctionReference<
  "mutation",
  { inviteCode: string; playerKey: string; name?: string; description?: string; emblem?: string },
  null
>("groups:updatePlayerGroup");

const rotatePlayerInvite = makeFunctionReference<
  "mutation",
  { inviteCode: string; playerKey: string },
  { inviteCode: string }
>("groups:rotatePlayerInvite");

const removePlayerMember = makeFunctionReference<
  "mutation",
  { inviteCode: string; playerKey: string; memberPlayerKey: string },
  null
>("groups:removePlayerMember");

const transferPlayerOwnership = makeFunctionReference<
  "mutation",
  { inviteCode: string; playerKey: string; nextOwnerPlayerKey: string },
  null
>("groups:transferPlayerOwnership");

const archivePlayerGroup = makeFunctionReference<
  "mutation",
  { inviteCode: string; playerKey: string },
  null
>("groups:archivePlayerGroup");

function convexUrl(): string | undefined {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL?.trim();
  return url ? url : undefined;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const playerKey = parsePlayerKey(params.get("playerKey"));
  const code = normalizeInviteCode(params.get("code") ?? "");
  const dateKeyRaw = params.get("dateKey")?.trim() || undefined;
  const dateKey = dateKeyRaw && isValidDateKey(dateKeyRaw) ? dateKeyRaw : undefined;
  if (params.get("code") && !isValidInviteCode(code)) {
    return NextResponse.json({ ok: false, error: "No group matches that invite code." }, { status: 400 });
  }
  if (dateKeyRaw && !dateKey) {
    return NextResponse.json({ ok: false, error: "Invalid date" }, { status: 400 });
  }
  if (!params.get("code") && params.get("playerKey") && !playerKey) {
    return NextResponse.json({ ok: false, error: "A field notebook key is required." }, { status: 400 });
  }
  const url = convexUrl();
  if (!url) return NextResponse.json({ ok: true, mode: "local", groups: [], group: null });
  try {
    const client = await createConvexServerClient(url);
    if (code) {
      const group = await client.query(getPlayerGroup, { inviteCode: code, dateKey });
      return NextResponse.json({ ok: true, mode: "convex", group });
    }
    if (!playerKey) {
      return NextResponse.json({ ok: false, error: "A field notebook key is required." }, { status: 400 });
    }
    const groups = await client.query(listPlayerGroups, { playerKey, dateKey });
    return NextResponse.json({ ok: true, mode: "convex", groups });
  } catch {
    return NextResponse.json({ ok: false, mode: "local", error: "Groups sync unavailable" }, { status: 503 });
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid group payload" }, { status: 400 });
  }
  const action = asString(body.action);
  const playerKey = parsePlayerKey(body.playerKey);
  if (!playerKey) {
    return NextResponse.json({ ok: false, error: "A field notebook key is required." }, { status: 400 });
  }
  const url = convexUrl();
  if (!url) return NextResponse.json({ ok: true, mode: "local" });
  try {
    const client = await createConvexServerClient(url);
    if (action === "create") {
      const result = await client.mutation(createPlayerGroup, {
        playerKey,
        displayName: asString(body.displayName) || "Naturalist",
        name: asString(body.name),
        description: asString(body.description) || undefined,
        emblem: asString(body.emblem) || undefined,
        avatarEmblem: asString(body.avatarEmblem) || undefined,
        avatarColor: asString(body.avatarColor) || undefined,
      });
      return NextResponse.json({ ok: true, mode: "convex", ...result });
    }
    if (action === "join") {
      const result = await client.mutation(joinPlayerGroup, {
        inviteCode: asString(body.inviteCode),
        playerKey,
        displayName: asString(body.displayName) || "Naturalist",
        avatarEmblem: asString(body.avatarEmblem) || undefined,
        avatarColor: asString(body.avatarColor) || undefined,
      });
      return NextResponse.json({ ok: true, mode: "convex", ...result });
    }
    const inviteCode = asString(body.inviteCode);
    if (action === "leave") {
      const result = await client.mutation(leavePlayerGroup, { inviteCode, playerKey });
      return NextResponse.json({ ok: true, mode: "convex", ...result });
    }
    if (action === "update") {
      await client.mutation(updatePlayerGroup, {
        inviteCode,
        playerKey,
        name: asString(body.name) || undefined,
        description: typeof body.description === "string" ? body.description : undefined,
        emblem: asString(body.emblem) || undefined,
      });
      return NextResponse.json({ ok: true, mode: "convex" });
    }
    if (action === "rotate") {
      const result = await client.mutation(rotatePlayerInvite, { inviteCode, playerKey });
      return NextResponse.json({ ok: true, mode: "convex", ...result });
    }
    if (action === "remove") {
      await client.mutation(removePlayerMember, {
        inviteCode,
        playerKey,
        memberPlayerKey: asString(body.memberPlayerKey),
      });
      return NextResponse.json({ ok: true, mode: "convex" });
    }
    if (action === "transfer") {
      await client.mutation(transferPlayerOwnership, {
        inviteCode,
        playerKey,
        nextOwnerPlayerKey: asString(body.nextOwnerPlayerKey),
      });
      return NextResponse.json({ ok: true, mode: "convex" });
    }
    if (action === "archive") {
      await client.mutation(archivePlayerGroup, { inviteCode, playerKey });
      return NextResponse.json({ ok: true, mode: "convex" });
    }
    return NextResponse.json({ ok: false, error: "Unknown group action" }, { status: 400 });
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "Could not update this group.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
