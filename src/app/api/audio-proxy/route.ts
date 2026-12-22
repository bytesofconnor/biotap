import { NextResponse } from "next/server";
import { resolveAllowlistedAudioUrl } from "@/data/verifiedBirdAudio";

const ALLOWED_HOSTS = new Set(["static.inaturalist.org", "upload.wikimedia.org"]);

function corsHeaders(contentType?: string | null): HeadersInit {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Cache-Control": "public, max-age=86400",
    ...(contentType ? { "Content-Type": contentType } : {}),
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

async function proxyAudio(request: Request) {
  const { searchParams } = new URL(request.url);
  const target = resolveAllowlistedAudioUrl({
    speciesId: searchParams.get("speciesId"),
    url: searchParams.get("url"),
  });

  if (!target) {
    return NextResponse.json({ error: "Audio URL is not allowlisted" }, { status: 400, headers: corsHeaders() });
  }

  let parsed: URL;
  try {
    parsed = new URL(target);
  } catch {
    return NextResponse.json({ error: "Invalid allowlisted URL" }, { status: 400, headers: corsHeaders() });
  }

  if (parsed.protocol !== "https:" || !ALLOWED_HOSTS.has(parsed.hostname)) {
    return NextResponse.json({ error: "Audio host is not allowlisted" }, { status: 400, headers: corsHeaders() });
  }

  const upstream = await fetch(parsed, {
    redirect: "follow",
    headers: { Accept: "audio/*,application/ogg,*/*" },
  });

  if (!upstream.ok || !upstream.body) {
    return NextResponse.json({ error: "Upstream audio unavailable" }, { status: 502, headers: corsHeaders() });
  }

  const finalUrl = new URL(upstream.url);
  if (!ALLOWED_HOSTS.has(finalUrl.hostname)) {
    return NextResponse.json({ error: "Redirect left the allowlist" }, { status: 502, headers: corsHeaders() });
  }

  const contentType = upstream.headers.get("content-type") ?? "application/octet-stream";
  return new NextResponse(upstream.body, {
    status: 200,
    headers: corsHeaders(contentType),
  });
}

export async function GET(request: Request) {
  return proxyAudio(request);
}

export async function HEAD(request: Request) {
  return proxyAudio(request);
}
