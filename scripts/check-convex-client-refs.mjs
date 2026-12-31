#!/usr/bin/env node
/**
 * Fail when app code references a Convex function that is not a public export.
 * Cheap source scan: no Convex deploy, no network.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
const CONVEX_DIR = join(ROOT, "convex");
const SRC_DIR = join(ROOT, "src");

const PUBLIC_EXPORT_RE =
  /export const (\w+) = (query|mutation|action|internalQuery|internalMutation|internalAction)\b/g;
const AUTH_EXPORT_RE = /export const \{([^}]+)\} = convexAuth\(/g;
const API_REF_RE = /\bapi\.([A-Za-z_]\w*)\.([A-Za-z_]\w*)\b/g;
const FUNCTION_REF_RE = /["']([A-Za-z_]\w*):([A-Za-z_]\w*)["']/g;

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      if (entry === "_generated" || entry === "node_modules") continue;
      walk(full, files);
    } else if (/\.(ts|tsx|js|mjs)$/.test(entry) && !entry.endsWith(".test.ts") && !entry.endsWith(".test.tsx")) {
      files.push(full);
    }
  }
  return files;
}

export function collectPublicConvexFunctions(convexDir = CONVEX_DIR) {
  const publicFns = new Set();
  const internalFns = new Set();

  for (const file of walk(convexDir)) {
    const moduleName = relative(convexDir, file).replace(/\.(ts|js)$/, "").replaceAll("\\", "/");
    if (moduleName.includes("/")) continue;
    const source = readFileSync(file, "utf8");

    for (const match of source.matchAll(PUBLIC_EXPORT_RE)) {
      const [, name, kind] = match;
      const id = `${moduleName}:${name}`;
      if (kind.startsWith("internal")) internalFns.add(id);
      else publicFns.add(id);
    }

    for (const match of source.matchAll(AUTH_EXPORT_RE)) {
      for (const raw of match[1].split(",")) {
        const name = raw.trim().split(/\s+as\s+/)[0]?.trim();
        if (name) publicFns.add(`${moduleName}:${name}`);
      }
    }
  }

  return { publicFns, internalFns };
}

export function collectClientConvexRefs(srcDir = SRC_DIR) {
  const refs = [];
  for (const file of walk(srcDir)) {
    const source = readFileSync(file, "utf8");
    const rel = relative(ROOT, file);
    for (const match of source.matchAll(API_REF_RE)) {
      refs.push({ file: rel, id: `${match[1]}:${match[2]}` });
    }
    if (source.includes("makeFunctionReference")) {
      for (const match of source.matchAll(FUNCTION_REF_RE)) {
        refs.push({ file: rel, id: `${match[1]}:${match[2]}` });
      }
    }
  }
  return refs;
}

export function findMissingConvexClientRefs({
  convexDir = CONVEX_DIR,
  srcDir = SRC_DIR,
} = {}) {
  const { publicFns, internalFns } = collectPublicConvexFunctions(convexDir);
  const missing = [];
  for (const ref of collectClientConvexRefs(srcDir)) {
    if (publicFns.has(ref.id)) continue;
    missing.push({
      ...ref,
      reason: internalFns.has(ref.id)
        ? "internal Convex function"
        : "not exported from convex/",
    });
  }
  return missing;
}

export function assertConvexClientRefs(options) {
  const missing = findMissingConvexClientRefs(options);
  if (missing.length === 0) return;
  const lines = missing.map((entry) => `  ${entry.id} (${entry.reason}) in ${entry.file}`);
  throw new Error(
    `Client code references Convex functions that are not public exports:\n${lines.join("\n")}`,
  );
}

const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  try {
    assertConvexClientRefs();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
