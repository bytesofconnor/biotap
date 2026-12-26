import { afterEach, describe, expect, it } from "vitest";
import { liveConvexReadable } from "./convexLive";

const ORIGINAL = process.env.NEXT_PUBLIC_CONVEX_URL;

afterEach(() => {
  if (ORIGINAL == null) delete process.env.NEXT_PUBLIC_CONVEX_URL;
  else process.env.NEXT_PUBLIC_CONVEX_URL = ORIGINAL;
});

describe("live Convex reads", () => {
  it("stays offline when Convex is unset", () => {
    delete process.env.NEXT_PUBLIC_CONVEX_URL;
    expect(liveConvexReadable()).toBe(false);
  });
});
