#!/usr/bin/env node
/**
 * Vercel build entry. Production deploys Convex functions before the Next.js
 * build so the live site never ships queries the backend does not have.
 *
 * Preview and local builds stay on the plain Next.js build and never touch
 * production Convex.
 */
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { prepareConvexDeployKey } from "./convex-deploy-key.mjs";

export const PLAIN_BUILD_COMMAND = "npm";
export const PLAIN_BUILD_ARGS = ["run", "build"];
export const CONVEX_DEPLOY_ARGS = ["convex", "deploy"];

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
  const result = spawnSync(command, args, {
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

  // Deploy functions first. `convex deploy --cmd` runs the frontend command
  // *before* pushing functions, which is the opposite of the required order.
  run("npx", CONVEX_DEPLOY_ARGS, envWithCleanDeployKey(env, plan.deployKey ?? ""));
  // Idempotent: upserts every catalog species and the seed puzzle window.
  // Published days before the Wave 350 schedule start stay on the prior pool.
  run("npm", ["run", "convex:seed"], envWithCleanDeployKey(env, plan.deployKey ?? ""));
  run(PLAIN_BUILD_COMMAND, PLAIN_BUILD_ARGS, restoreProdConvexUrl(env, preservedUrl));
  return plan;
}

const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  runVercelBuild();
}
