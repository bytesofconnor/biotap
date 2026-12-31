import { describe, expect, it } from "vitest";
import {
  collectClientConvexRefs,
  collectPublicConvexFunctions,
  findMissingConvexClientRefs,
} from "../../scripts/check-convex-client-refs.mjs";

describe("Convex client function references", () => {
  it("exports every Convex function the app calls", () => {
    const { publicFns } = collectPublicConvexFunctions();
    expect(publicFns.has("users:accountDossier")).toBe(true);
    expect(collectClientConvexRefs().some((ref) => ref.id === "users:accountDossier")).toBe(true);
    expect(findMissingConvexClientRefs()).toEqual([]);
  });
});
