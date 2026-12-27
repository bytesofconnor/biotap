import { NextResponse } from "next/server";
import {
  BIO_SCAN_GATEWAY_URL,
  BIO_SCAN_MAX_PAYLOAD_BYTES,
  bioScanModelId,
  bioScanSystemPrompt,
  decodeScanImageBase64,
  enrichBioScanResult,
  extractJsonObject,
  isAllowedScanMime,
  parseBioScanModelResult,
  type BioScanApiError,
} from "@/lib/bioScan";
import { clientIpFromRequest, takeBioScanRateLimit } from "@/lib/bioScanRateLimit";

export const runtime = "nodejs";
export const maxDuration = 30;

function errorResponse(status: number, error: string, code: BioScanApiError["code"], extra?: HeadersInit) {
  return NextResponse.json({ ok: false, error, code } satisfies BioScanApiError, { status, headers: extra });
}

function gatewayKey(): string | undefined {
  const key = process.env.AI_GATEWAY_API_KEY?.trim();
  return key || undefined;
}

async function readGatewayJson(response: Response): Promise<unknown> {
  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: unknown } }>;
  };
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content === "string") return extractJsonObject(content);
  if (Array.isArray(content)) {
    const text = content
      .map((part) => (part && typeof part === "object" && "text" in part ? String((part as { text?: unknown }).text ?? "") : ""))
      .join("\n");
    return extractJsonObject(text);
  }
  throw new Error("Vision model returned an empty identification");
}

export async function POST(request: Request) {
  const ip = clientIpFromRequest(request);
  const limited = takeBioScanRateLimit(ip);
  if (!limited.ok) {
    return errorResponse(429, "Too many bio-scans from this network. Wait a few minutes and try again.", "RATE_LIMITED", {
      "Retry-After": String(limited.retryAfterSec),
    });
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > BIO_SCAN_MAX_PAYLOAD_BYTES + 2048) {
    return errorResponse(413, "Photo payload is too large. Use a photo under 1.5 MB.", "INVALID_PAYLOAD");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "Send JSON with imageBase64 and mimeType.", "INVALID_PAYLOAD");
  }

  if (!body || typeof body !== "object") {
    return errorResponse(400, "Send JSON with imageBase64 and mimeType.", "INVALID_PAYLOAD");
  }

  const row = body as Record<string, unknown>;
  const mimeType = typeof row.mimeType === "string" ? row.mimeType.trim().toLowerCase() : "";
  const imageBase64 = typeof row.imageBase64 === "string" ? row.imageBase64 : "";
  if (!imageBase64) {
    return errorResponse(400, "imageBase64 is required.", "INVALID_PAYLOAD");
  }

  let decoded: ReturnType<typeof decodeScanImageBase64>;
  try {
    decoded = decodeScanImageBase64(imageBase64);
  } catch {
    return errorResponse(400, "imageBase64 is not valid base64.", "INVALID_PAYLOAD");
  }

  const resolvedMime = decoded.mimeFromDataUrl?.toLowerCase() || mimeType;
  if (!isAllowedScanMime(resolvedMime) || (mimeType && mimeType !== resolvedMime && !isAllowedScanMime(mimeType))) {
    return errorResponse(400, "mimeType must be image/jpeg, image/png, or image/webp.", "INVALID_PAYLOAD");
  }
  if (decoded.bytes <= 32 || decoded.bytes > BIO_SCAN_MAX_PAYLOAD_BYTES) {
    return errorResponse(413, "Photo payload is too large. Use a photo under 1.5 MB.", "INVALID_PAYLOAD");
  }

  const apiKey = gatewayKey();
  if (!apiKey) {
    return errorResponse(
      503,
      "Bio-scan is unavailable because AI_GATEWAY_API_KEY is not configured. Add the key to identify wildlife photos.",
      "SCAN_UNAVAILABLE",
    );
  }

  try {
    const upstream = await fetch(BIO_SCAN_GATEWAY_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: bioScanModelId(),
        temperature: 0.1,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: bioScanSystemPrompt() },
          {
            role: "user",
            content: [
              { type: "text", text: "Identify the wildlife in this photograph. Return only the JSON object." },
              {
                type: "image_url",
                image_url: { url: `data:${resolvedMime};base64,${decoded.payload}` },
              },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(25_000),
    });

    if (!upstream.ok) {
      return errorResponse(502, "The vision model could not read this photo. Try a sharper frame.", "UPSTREAM_FAILED");
    }

    const parsed = parseBioScanModelResult(await readGatewayJson(upstream));
    return NextResponse.json(enrichBioScanResult(parsed));
  } catch {
    return errorResponse(502, "The vision model could not read this photo. Try a sharper frame.", "UPSTREAM_FAILED");
  }
}
