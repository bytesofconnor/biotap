import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  CONVEX_SEED_COMMAND,
  assertInstalledBinaries,
  planVercelBuild,
  resolveInstalledBinary,
  vercelBuildSpawnCommands,
} from "../../scripts/vercel-build.mjs";

const VALID_KEY = "prod:flexible-alligator-399|unit-test-secret";

describe("Vercel Convex deploy plan", () => {
  it("deploys Convex only for production builds that have a deploy key", () => {
    expect(
      planVercelBuild({
        VERCEL_ENV: "production",
        CONVEX_DEPLOY_KEY: `  "${VALID_KEY}"\n`,
        NEXT_PUBLIC_CONVEX_URL: "https://flexible-alligator-399.convex.cloud",
      }),
    ).toMatchObject({
      action: "deploy-convex-then-build",
      convexUrl: "https://flexible-alligator-399.convex.cloud",
      deployKey: VALID_KEY,
    });
  });

  it("warns and keeps the plain build when production is missing the deploy key", () => {
    expect(planVercelBuild({ VERCEL_ENV: "production" }).action).toBe("plain-build-missing-key");
  });

  it("fails closed when production has a malformed deploy key", () => {
    const plan = planVercelBuild({
      VERCEL_ENV: "production",
      CONVEX_DEPLOY_KEY: "prod:flexible-alligator-399",
    });
    expect(plan.action).toBe("invalid-deploy-key");
    expect(plan.diagnostics).toContain("containsPipe=false");
    expect(plan.diagnostics).toContain("decodedPercentPipe=false");
    expect(plan.diagnostics).not.toContain("unit-test-secret");
  });

  it("deploys Convex when Vercel injects a percent-encoded pipe", () => {
    const encoded = "prod:flexible-alligator-399%7Cunit-test-secret";
    expect(
      planVercelBuild({
        VERCEL_ENV: "production",
        CONVEX_DEPLOY_KEY: encoded,
        NEXT_PUBLIC_CONVEX_URL: "https://flexible-alligator-399.convex.cloud",
      }),
    ).toMatchObject({
      action: "deploy-convex-then-build",
      deployKey: VALID_KEY,
    });
  });

  it("never deploys Convex from preview, development, or local builds", () => {
    expect(planVercelBuild({ VERCEL_ENV: "preview", CONVEX_DEPLOY_KEY: VALID_KEY }).action).toBe("plain-build");
    expect(planVercelBuild({ VERCEL_ENV: "development", CONVEX_DEPLOY_KEY: VALID_KEY }).action).toBe("plain-build");
    expect(planVercelBuild({ CONVEX_DEPLOY_KEY: VALID_KEY }).action).toBe("plain-build");
  });

  it("points Vercel at the production Convex deploy script", () => {
    const vercel = JSON.parse(readFileSync(path.resolve(__dirname, "../../vercel.json"), "utf8")) as {
      buildCommand?: string;
    };
    expect(vercel.buildCommand).toBe("node scripts/vercel-build.mjs");
  });

  it("resolves every production spawn command to an installed binary", () => {
    const commands = vercelBuildSpawnCommands("deploy-convex-then-build");
    expect(commands).toEqual(["npx", "convex", "tsx", "npm"]);
    expect(commands).toContain(CONVEX_SEED_COMMAND);
    const resolved = assertInstalledBinaries(commands);
    expect(resolved).toHaveLength(commands.length);
    for (const binary of resolved) {
      expect(binary.length).toBeGreaterThan(0);
    }
    expect(resolveInstalledBinary("tsx")).toContain(`${path.sep}node_modules${path.sep}.bin${path.sep}tsx`);
  });

  it("fails closed when a spawn command is not installed", () => {
    expect(() => resolveInstalledBinary("vite-node")).toThrow(/vite-node/);
  });

  it("seeds with tsx rather than a missing vite-node binary", () => {
    const pkg = JSON.parse(readFileSync(path.resolve(__dirname, "../../package.json"), "utf8")) as {
      scripts?: { "convex:seed"?: string };
      dependencies?: { tsx?: string };
    };
    expect(pkg.scripts?.["convex:seed"]).toBe("tsx scripts/seed-convex.ts");
    expect(pkg.scripts?.["convex:seed"]).not.toContain("vite-node");
    expect(pkg.dependencies?.tsx).toBeTruthy();
  });
});
