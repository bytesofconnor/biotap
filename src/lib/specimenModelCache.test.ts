import { afterEach, describe, expect, it, vi } from "vitest";
import {
  loadSpecimenModel,
  prefetchSpecimenModel,
  prefetchUpcomingSpecimenModels,
  resetSpecimenModelCacheForTests,
  upcomingModelUrls,
} from "./specimenModelCache";

afterEach(() => {
  resetSpecimenModelCacheForTests();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("specimen model cache", () => {
  it("lists the next one or two safe GLB urls", () => {
    const urls = ["/models/jaguar.134bf2f9.glb", "/models/markhor.20c470e3.glb", "/models/atlantic-puffin.e79b052c.glb"];
    expect(upcomingModelUrls(urls, 0, 2)).toEqual([
      "/models/markhor.20c470e3.glb",
      "/models/atlantic-puffin.e79b052c.glb",
    ]);
    expect(upcomingModelUrls(urls, 2, 2)).toEqual([]);
    expect(upcomingModelUrls(["https://evil.example/x.glb", "/models/jaguar.134bf2f9.glb"], 0, 1)).toEqual([
      "/models/jaguar.134bf2f9.glb",
    ]);
  });

  it("reuses one in-flight fetch for the same model", async () => {
    const buffer = new ArrayBuffer(8);
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => buffer,
    });
    vi.stubGlobal("fetch", fetchMock);

    const first = prefetchSpecimenModel("/models/jaguar.134bf2f9.glb");
    const second = loadSpecimenModel("/models/jaguar.134bf2f9.glb");
    await expect(first).resolves.toBe(buffer);
    const loaded = await second;
    expect(loaded.byteLength).toBe(buffer.byteLength);
    expect(loaded).not.toBe(buffer);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("prefetches upcoming models without throwing", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(4),
    });
    vi.stubGlobal("fetch", fetchMock);
    prefetchUpcomingSpecimenModels(
      ["/models/jaguar.134bf2f9.glb", "/models/markhor.20c470e3.glb", "/models/atlantic-puffin.e79b052c.glb"],
      0,
      2,
    );
    await Promise.resolve();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
