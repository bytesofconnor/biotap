import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { planVercelBuild } from "../../scripts/vercel-build.mjs";

describe("Vercel Convex deploy plan", () => {
  it("deploys Convex only for production builds that have a deploy key", () => {
    expect(
      planVercelBuild({
        VERCEL_ENV: "production",
        CONVEX_DEPLOY_KEY: "prod-key",
        NEXT_PUBLIC_CONVEX_URL: "https://flexible-alligator-399.convex.cloud",
      }),
    ).toMatchObject({
      action: "deploy-convex-then-build",
      convexUrl: "https://flexible-alligator-399.convex.cloud",
    });
  });

  it("warns and keeps the plain build when production is missing the deploy key", () => {
    expect(planVercelBuild({ VERCEL_ENV: "production" }).action).toBe("plain-build-missing-key");
  });

  it("never deploys Convex from preview, development, or local builds", () => {
    expect(planVercelBuild({ VERCEL_ENV: "preview", CONVEX_DEPLOY_KEY: "prod-key" }).action).toBe("plain-build");
    expect(planVercelBuild({ VERCEL_ENV: "development", CONVEX_DEPLOY_KEY: "prod-key" }).action).toBe("plain-build");
    expect(planVercelBuild({ CONVEX_DEPLOY_KEY: "prod-key" }).action).toBe("plain-build");
  });

  it("points Vercel at the production Convex deploy script", () => {
    const vercel = JSON.parse(readFileSync(path.resolve(__dirname, "../../vercel.json"), "utf8")) as {
      buildCommand?: string;
    };
    expect(vercel.buildCommand).toBe("node scripts/vercel-build.mjs");
  });
});
