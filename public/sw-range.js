/* Shared with unit tests. Keep in sync with src/lib/offline/audioRange.ts */
(function (root) {
  function parseByteRange(rangeHeader, size) {
    if (!rangeHeader) return { type: "full" };
    var match = /^bytes=(\d*)-(\d*)$/i.exec(String(rangeHeader).trim());
    if (!match) return { type: "invalid" };
    var startToken = match[1] || "";
    var endToken = match[2] || "";
    if (startToken === "" && endToken === "") return { type: "invalid" };

    if (startToken === "") {
      var suffix = Number(endToken);
      if (!isFinite(suffix) || suffix <= 0) return { type: "invalid" };
      return { type: "range", start: Math.max(0, size - suffix), end: Math.max(0, size - 1) };
    }

    var start = Number(startToken);
    var end = endToken === "" ? size - 1 : Number(endToken);
    if (!isFinite(start) || !isFinite(end) || start < 0 || end < start || start >= size) {
      return { type: "invalid" };
    }
    return { type: "range", start: start, end: Math.min(end, size - 1) };
  }

  function audioContentType(pathname, fallback) {
    if (/\.mp3$/i.test(pathname)) return "audio/mpeg";
    if (/\.(m4a|mp4)$/i.test(pathname)) return "audio/mp4";
    if (/\.ogg$/i.test(pathname)) return "audio/ogg";
    if (/\.wav$/i.test(pathname)) return "audio/wav";
    return fallback || "audio/mpeg";
  }

  function buildAudioRangeResponse(buffer, rangeHeader, contentType) {
    var size = buffer.byteLength;
    var parsed = parseByteRange(rangeHeader, size);
    var type = contentType || "audio/mpeg";
    if (parsed.type === "invalid") {
      return new Response(null, {
        status: 416,
        statusText: "Range Not Satisfiable",
        headers: {
          "Accept-Ranges": "bytes",
          "Content-Type": type,
          "Content-Range": "bytes */" + size,
        },
      });
    }
    if (parsed.type === "full") {
      return new Response(buffer, {
        status: 200,
        headers: {
          "Accept-Ranges": "bytes",
          "Content-Type": type,
          "Content-Length": String(size),
        },
      });
    }
    var slice = buffer.slice(parsed.start, parsed.end + 1);
    return new Response(slice, {
      status: 206,
      statusText: "Partial Content",
      headers: {
        "Accept-Ranges": "bytes",
        "Content-Type": type,
        "Content-Length": String(slice.byteLength),
        "Content-Range": "bytes " + parsed.start + "-" + parsed.end + "/" + size,
      },
    });
  }

  root.parseByteRange = parseByteRange;
  root.audioContentType = audioContentType;
  root.buildAudioRangeResponse = buildAudioRangeResponse;
})(typeof self !== "undefined" ? self : globalThis);
