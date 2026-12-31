#!/usr/bin/env node
/**
 * Vercel build entry. Production deploys Convex functions before the Next.js
 * build so the live site never ships queries the backend does not have.
 *
 * Preview and local builds stay on the plain Next.js build and never touch
 * production Convex.
 */
import { spawnSync } from "node:child_process";
import { accessSync, constants } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { prepareConvexDeployKey } from "./convex-deploy-key.mjs";

export const PLAIN_BUILD_COMMAND = "npm";
export const PLAIN_BUILD_ARGS = ["run", "build"];
export const CONVEX_DEPLOY_COMMAND = "npx";
export const CONVEX_DEPLOY_ARGS = ["convex", "deploy"];
export const CONVEX_SEED_COMMAND = "tsx";
export const CONVEX_SEED_ARGS = ["scripts/seed-convex.ts"];
export const CONVEX_SEED_DRY_RUN_ARGS = ["scripts/seed-convex.ts", "--dry-run"];
export const BUILD_DRY_RUN_ENV = "BIOTAP_VERCEL_BUILD_DRY_RUN";

/**
 * Commands a production Vercel build spawns, including package bins that
 * `npx` must resolve. Preview builds only spawn the Next.js build.
 * @param {"plain-build" | "plain-build-missing-key" | "invalid-deploy-key" | "deploy-convex-then-build"} action
 */
export function vercelBuildSpawnCommands(action) {
  if (action === "deploy-convex-then-build") {
    return [CONVEX_DEPLOY_COMMAND, "convex", CONVEX_SEED_COMMAND, PLAIN_BUILD_COMMAND];
  }
  if (action === "invalid-deploy-key") return [];
  return [PLAIN_BUILD_COMMAND];
}

/**
 * @param {string} command
 * @param {string} [cwd]
 * @param {Record<string, string | undefined>} [env]
 */
export function resolveInstalledBinary(command, cwd = process.cwd(), env = process.env) {
  if (command.includes("/") || command.includes("\\") || path.isAbsolute(command)) {
    accessSync(command, constants.X_OK);
    return command;
  }

  const localBin = path.join(cwd, "node_modules", ".bin", command);
  try {
    accessSync(localBin, constants.X_OK);
    return localBin;
  } catch {
    // Fall through to PATH for host tools such as node, npm, and npx.
  }

  for (const dir of (env.PATH ?? "").split(path.delimiter)) {
    if (!dir) continue;
    const candidate = path.join(dir, command);
    try {
      accessSync(candidate, constants.X_OK);
      return candidate;
    } catch {
      // Keep scanning PATH.
    }
  }

  throw new Error(`Build command "${command}" is not an installed binary`);
}

/**
 * @param {string[]} commands
 * @param {string} [cwd]
 * @param {Record<string, string | undefined>} [env]
 */
export function assertInstalledBinaries(commands, cwd = process.cwd(), env = process.env) {
  return commands.map((command) => resolveInstalledBinary(command, cwd, env));
}

/**
 * @param {Record<string, string | undefined>} [env]
 */
export function planVercelBuild(env = process.env) {
  const vercelEnv = env.VERCEL_ENV ?? "";
  const prepared = prepareConvexDeployKey(env.CONVEX_DEPLOY_KEY);
  const convexUrl = env.NEXT_PUBLIC_CONVEX_URL?.trim() ?? "";

  if (vercelEnv !== "production") {
    return {
      action: "plain-build",
      reason: vercelEnv ? `VERCEL_ENV=${vercelEnv}` : "not a Vercel production build",
      convexUrl,
    };
  }

  if (prepared.missing) {
    return {
      action: "plain-build-missing-key",
      reason: "production build is missing CONVEX_DEPLOY_KEY",
      convexUrl,
    };
  }

  if (!prepared.ok) {
    return {
      action: "invalid-deploy-key",
      reason: "production CONVEX_DEPLOY_KEY failed format checks",
      convexUrl,
      diagnostics: prepared.diagnostics,
    };
  }

  return {
    action: "deploy-convex-then-build",
    reason: "production build with CONVEX_DEPLOY_KEY",
    convexUrl,
    deployKey: prepared.key,
  };
}

/**
 * @param {string} command
 * @param {string[]} args
 * @param {Record<string, string | undefined>} [env]
 */
function run(command, args, env = process.env) {
  const binary = resolveInstalledBinary(command, process.cwd(), env);
  const result = spawnSync(binary, args, {
    stdio: "inherit",
    env,
    shell: false,
  });
  if (result.error) {
    console.error(result.error);
    process.exit(1);
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

/**
 * @param {Record<string, string | undefined>} env
 */
function isBuildDryRun(env) {
  const value = env[BUILD_DRY_RUN_ENV]?.trim().toLowerCase() ?? "";
  return value === "1" || value === "true" || value === "yes";
}

function warnMissingDeployKey() {
  const banner = [
    "",
    "!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!",
    "!!  CONVEX_DEPLOY_KEY is missing on this Vercel PRODUCTION build.     !!",
    "!!  Convex functions will NOT be deployed. Signed-in users can hit    !!",
    "!!  crash screens if the frontend calls a function prod does not have.!!",
    "!!  Add the Convex production deploy key as CONVEX_DEPLOY_KEY on      !!",
    "!!  Vercel → Project → Settings → Environment Variables → Production. !!",
    "!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!",
    "",
  ].join("\n");
  console.error(banner);
}

/**
 * @param {Record<string, string | undefined>} env
 * @param {string} preservedUrl
 */
function restoreProdConvexUrl(env, preservedUrl) {
  if (!preservedUrl) return env;
  return { ...env, NEXT_PUBLIC_CONVEX_URL: preservedUrl };
}

/**
 * @param {Record<string, string | undefined>} env
 * @param {string} deployKey
 */
function envWithCleanDeployKey(env, deployKey) {
  return { ...env, CONVEX_DEPLOY_KEY: deployKey };
}

/**
 * @param {Record<string, string | undefined>} [env]
 */
export function runVercelBuild(env = process.env) {
  const plan = planVercelBuild(env);
  const preservedUrl = plan.convexUrl;

  if (plan.action === "plain-build-missing-key") {
    warnMissingDeployKey();
    run(PLAIN_BUILD_COMMAND, PLAIN_BUILD_ARGS, restoreProdConvexUrl(env, preservedUrl));
    return plan;
  }

  if (plan.action === "plain-build") {
    console.log(`Skipping Convex deploy (${plan.reason}). Running the plain Next.js build.`);
    run(PLAIN_BUILD_COMMAND, PLAIN_BUILD_ARGS, restoreProdConvexUrl(env, preservedUrl));
    return plan;
  }

  if (plan.action === "invalid-deploy-key") {
    console.error(plan.diagnostics);
    process.exit(1);
  }

  console.log("Vercel production: deploying Convex functions before the Next.js build.");
  console.log("After deploy, the catalog seed upserts species and refreshes the puzzle window without rewriting pinned past days.");
  if (preservedUrl) {
    console.log(`Keeping NEXT_PUBLIC_CONVEX_URL=${preservedUrl}`);
  } else {
    console.warn("NEXT_PUBLIC_CONVEX_URL is unset; the Next.js build will use whatever Convex deploy leaves in the environment.");
  }

  const deployEnv = envWithCleanDeployKey(env, plan.deployKey ?? "");
  assertInstalledBinaries(vercelBuildSpawnCommands(plan.action), process.cwd(), deployEnv);

  if (isBuildDryRun(env)) {
    console.log(`Dry run (${BUILD_DRY_RUN_ENV}): skipping Convex deploy and the Next.js build.`);
    run(CONVEX_SEED_COMMAND, CONVEX_SEED_DRY_RUN_ARGS, deployEnv);
    return plan;
  }

  // Deploy functions first. `convex deploy --cmd` runs the frontend command
  // *before* pushing functions, which is the opposite of the required order.
  run(CONVEX_DEPLOY_COMMAND, CONVEX_DEPLOY_ARGS, deployEnv);
  // Idempotent: upserts every catalog species and the seed puzzle window.
  // Published days before the Wave 350 schedule start stay on the prior pool.
  run(CONVEX_SEED_COMMAND, CONVEX_SEED_ARGS, deployEnv);
  run(PLAIN_BUILD_COMMAND, PLAIN_BUILD_ARGS, restoreProdConvexUrl(env, preservedUrl));
  return plan;
}

const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  runVercelBuild();
}
