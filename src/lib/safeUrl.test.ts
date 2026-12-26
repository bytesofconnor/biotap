import { describe, expect, it } from "vitest";
import { safeExternalHref, safeImageSrc, safeModelSrc } from "./safeUrl";

describe("safe URLs", () => {
  it("allows https attribution links and same-origin image paths", () => {
    expect(safeExternalHref("https://commons.wikimedia.org/wiki/File:Bird.mp3")).toMatch(/^https:\/\/commons\.wikimedia\.org/);
    expect(safeImageSrc("/models/okapi.glb")).toBe("/models/okapi.glb");
    expect(safeImageSrc("https://thumb.wikimedia.org/wikipedia/commons/thumb/a.jpg")).toContain("https://thumb.wikimedia.org");
  });

  it("rejects javascript, data, and credentialed URLs", () => {
    expect(safeExternalHref("javascript:alert(1)")).toBeNull();
    expect(safeExternalHref("http://example.com")).toBeNull();
    expect(safeExternalHref("https://user:pass@evil.example/x")).toBeNull();
    expect(safeImageSrc("javascript:alert(1)")).toBeNull();
    expect(safeImageSrc("//evil.example/x.png")).toBeNull();
  });

  it("allows only same-origin GLB model paths", () => {
    expect(safeModelSrc("/models/okapi.glb")).toBe("/models/okapi.glb");
    expect(safeModelSrc("/models/../secret.glb")).toBeNull();
    expect(safeModelSrc("https://evil.example/models/okapi.glb")).toBeNull();
    expect(safeModelSrc("javascript:alert(1)")).toBeNull();
  });
});
