import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { buildAudioRangeResponse, parseByteRange } from "./audioRange";

function loadServiceWorkerRangeHelper() {
  const source = readFileSync(path.resolve(__dirname, "../../../public/sw-range.js"), "utf8");
  const sandbox: { self: Record<string, unknown>; Response: typeof Response; Headers: typeof Headers } = {
    self: {},
    Response,
    Headers,
  };
  vm.runInNewContext(source, sandbox);
  return sandbox.self as {
    parseByteRange: typeof parseByteRange;
    buildAudioRangeResponse: typeof buildAudioRangeResponse;
  };
}

describe("audio range helper", () => {
  it("parses iOS probe, open-ended, and invalid ranges", () => {
    expect(parseByteRange("bytes=0-1", 1000)).toEqual({ type: "range", start: 0, end: 1 });
    expect(parseByteRange("bytes=0-", 1000)).toEqual({ type: "range", start: 0, end: 999 });
    expect(parseByteRange("bytes=10-4", 1000)).toEqual({ type: "invalid" });
    expect(parseByteRange("bytes=1000-1001", 1000)).toEqual({ type: "invalid" });
  });

  it("returns 206 Partial Content for bytes=0-1 and 416 for invalid ranges", async () => {
    const buffer = new Uint8Array([1, 2, 3, 4, 5]).buffer;
    const partial = buildAudioRangeResponse(buffer, "bytes=0-1");
    expect(partial.status).toBe(206);
    expect(partial.headers.get("Content-Range")).toBe("bytes 0-1/5");
    expect(partial.headers.get("Accept-Ranges")).toBe("bytes");
    expect(partial.headers.get("Content-Type")).toBe("audio/mpeg");
    expect(partial.headers.get("Content-Length")).toBe("2");
    expect(new Uint8Array(await partial.arrayBuffer())).toEqual(new Uint8Array([1, 2]));

    const open = buildAudioRangeResponse(buffer, "bytes=0-");
    expect(open.status).toBe(206);
    expect(open.headers.get("Content-Range")).toBe("bytes 0-4/5");

    const invalid = buildAudioRangeResponse(buffer, "bytes=9-12");
    expect(invalid.status).toBe(416);
    expect(invalid.headers.get("Content-Range")).toBe("bytes */5");
  });

  it("matches the Service Worker helper for the same Range cases", async () => {
    const helper = loadServiceWorkerRangeHelper();
    const buffer = new Uint8Array([9, 8, 7, 6]).buffer;
    expect(helper.parseByteRange("bytes=0-1", 4)).toEqual({ type: "range", start: 0, end: 1 });
    const partial = helper.buildAudioRangeResponse(buffer, "bytes=0-1", "audio/mpeg");
    expect(partial.status).toBe(206);
    expect(partial.headers.get("Content-Range")).toBe("bytes 0-1/4");
    expect(helper.buildAudioRangeResponse(buffer, "bytes=-", "audio/mpeg").status).toBe(416);
  });
});
