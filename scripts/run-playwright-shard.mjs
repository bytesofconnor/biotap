import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SHARD = readShard();
const LIST_ONLY = process.argv.includes("--list-only");
const EXTRA_ARGS = process.argv.slice(2).filter((arg) => {
  return arg !== "--list-only" && !arg.startsWith("--shard=");
});

function readShard() {
  const arg = process.argv.find((value) => value.startsWith("--shard="));
  const raw = arg ? arg.slice("--shard=".length) : process.env.PLAYWRIGHT_SHARD;
  if (!raw) {
    throw new Error('Missing shard. Pass --shard=i/n or set PLAYWRIGHT_SHARD.');
  }
  const match = /^(\d+)\/(\d+)$/.exec(raw);
  if (!match) throw new Error(`Invalid shard "${raw}", expected i/n`);
  const index = Number(match[1]);
  const total = Number(match[2]);
  if (index < 1 || total < 1 || index > total) {
    throw new Error(`Invalid shard ${raw}`);
  }
  return { index, total };
}

function suiteFiles() {
  const script = JSON.parse(readFileSync("package.json", "utf8")).scripts?.["test:playwright"];
  if (!script) throw new Error("package.json is missing the test:playwright script");
  const files = script
    .split(/\s+/)
    .filter((token) => token.endsWith(".spec.ts") || token.endsWith(".spec.js"));
  if (files.length === 0) {
    throw new Error("test:playwright does not list any spec files");
  }
  return files;
}

function listTests(files) {
  const result = spawnSync(
    "npx",
    ["playwright", "test", ...files, "--list"],
    { encoding: "utf8" },
  );
  if (result.status !== 0) {
    throw new Error(`Failed to list Playwright tests\n${result.stdout}\n${result.stderr}`);
  }
  const tests = [];
  for (const line of result.stdout.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.includes(" › ")) continue;
    const file = trimmed.split(":")[0];
    const title = trimmed.slice(trimmed.indexOf(" › ") + 3);
    tests.push({
      file,
      title,
      listLine: trimmed,
      weight: testWeight(file, title),
    });
  }
  if (tests.length === 0) {
    throw new Error(`Playwright listed no tests for ${files.join(" ")}`);
  }
  return tests;
}

function testWeight(file, title) {
  // Weights are rough CI seconds so greedy packing spreads the SwiftShader
  // globe specs instead of leaving them clustered on one alphabetical shard.
  if (file.includes("paths-round-layout")) return 120;
  if (/MENU opens|globe settings opens|Hints opens|Daily 5 survives/.test(title)) return 110;
  if (/clean dock/.test(title)) return 55;
  if (/session field rule/.test(title)) return 50;
  if (file.includes("play-reveal-sheet")) return 35;
  if (file === "offline.spec.ts") return 25;
  if (
    file.includes("atlas-horizon") ||
    file.includes("atlas-field-guide") ||
    file.includes("birds-mode") ||
    file.includes("atlas-3d") ||
    file.includes("play-mobile-ux") ||
    file.includes("field-journal-nav")
  ) {
    return 20;
  }
  if (
    file.includes("wave21") ||
    file.includes("mobile-ux-polish") ||
    file.includes("wave20") ||
    file.includes("rankings")
  ) {
    return 12;
  }
  return 4;
}

function assignShards(tests, total) {
  const buckets = Array.from({ length: total }, (_, index) => ({
    id: index + 1,
    weight: 0,
    tests: [],
  }));
  const ranked = [...tests].sort((a, b) => b.weight - a.weight || a.listLine.localeCompare(b.listLine));
  for (const test of ranked) {
    buckets.sort((a, b) => a.weight - b.weight || a.id - b.id);
    buckets[0].tests.push(test);
    buckets[0].weight += test.weight;
  }
  return buckets;
}

function writeTestList(tests) {
  const dir = mkdtempSync(join(tmpdir(), "playwright-shard-"));
  const file = join(dir, "shard.txt");
  writeFileSync(file, `${tests.map((test) => test.listLine).join("\n")}\n`);
  return file;
}

const files = suiteFiles();
const tests = listTests(files);
const buckets = assignShards(tests, SHARD.total);
const assigned = buckets.find((bucket) => bucket.id === SHARD.index);
if (!assigned || assigned.tests.length === 0) {
  throw new Error(`Shard ${SHARD.index}/${SHARD.total} was assigned no tests`);
}

const covered = buckets.reduce((sum, bucket) => sum + bucket.tests.length, 0);
if (covered !== tests.length) {
  throw new Error(`Shard assignment covered ${covered} of ${tests.length} tests`);
}

console.log(
  `Playwright shard ${SHARD.index}/${SHARD.total}: ${assigned.tests.length}/${tests.length} tests, estimated weight ${assigned.weight}`,
);
for (const test of assigned.tests) {
  console.log(`  ${test.listLine}`);
}

if (LIST_ONLY) {
  process.exit(0);
}

const testList = writeTestList(assigned.tests);
const result = spawnSync(
  "npx",
  ["playwright", "test", ...files, `--test-list=${testList}`, ...EXTRA_ARGS],
  { stdio: "inherit" },
);
process.exit(result.status ?? 1);
