export type ParsedByteRange =
  | { type: "full" }
  | { type: "range"; start: number; end: number }
  | { type: "invalid" };

export function parseByteRange(rangeHeader: string | null | undefined, size: number): ParsedByteRange {
  if (!rangeHeader) return { type: "full" };
  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match) return { type: "invalid" };
  const startToken = match[1] ?? "";
  const endToken = match[2] ?? "";
  if (startToken === "" && endToken === "") return { type: "invalid" };

  if (startToken === "") {
    const suffix = Number(endToken);
    if (!Number.isFinite(suffix) || suffix <= 0) return { type: "invalid" };
    const start = Math.max(0, size - suffix);
    return { type: "range", start, end: Math.max(0, size - 1) };
  }

  const start = Number(startToken);
  const end = endToken === "" ? size - 1 : Number(endToken);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end < start || start >= size) {
    return { type: "invalid" };
  }
  return { type: "range", start, end: Math.min(end, size - 1) };
}

export function audioContentType(pathname: string, fallback = "audio/mpeg"): string {
  if (pathname.endsWith(".mp3")) return "audio/mpeg";
  if (pathname.endsWith(".m4a") || pathname.endsWith(".mp4")) return "audio/mp4";
  if (pathname.endsWith(".ogg")) return "audio/ogg";
  if (pathname.endsWith(".wav")) return "audio/wav";
  return fallback;
}

export function buildAudioRangeResponse(
  buffer: ArrayBuffer,
  rangeHeader: string | null | undefined,
  contentType = "audio/mpeg",
): Response {
  const size = buffer.byteLength;
  const parsed = parseByteRange(rangeHeader, size);
  const baseHeaders = {
    "Accept-Ranges": "bytes",
    "Content-Type": contentType,
    "Cache-Control": "public, max-age=31536000, immutable",
  };

  if (parsed.type === "invalid") {
    return new Response(null, {
      status: 416,
      statusText: "Range Not Satisfiable",
      headers: {
        ...baseHeaders,
        "Content-Range": `bytes */${size}`,
      },
    });
  }

  if (parsed.type === "full") {
    return new Response(buffer, {
      status: 200,
      headers: {
        ...baseHeaders,
        "Content-Length": String(size),
      },
    });
  }

  const slice = buffer.slice(parsed.start, parsed.end + 1);
  return new Response(slice, {
    status: 206,
    statusText: "Partial Content",
    headers: {
      ...baseHeaders,
      "Content-Length": String(slice.byteLength),
      "Content-Range": `bytes ${parsed.start}-${parsed.end}/${size}`,
    },
  });
}
