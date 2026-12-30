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

// Measured CI seconds from the slowest recent green run, rounded up.
// The menu drawer spec took 72s on the latest run after earlier samples near 47s.
const TEST_WEIGHTS = {
  "Atlas 3D preview spacing and modal \u203a binomial and 3D Preview badge keep a non-zero gap without overflow on phone": 7,
  "Atlas 3D preview spacing and modal \u203a clicking a 3D species opens the interactive preview and closes via button and Escape": 17,
  "Atlas 3D preview spacing and modal \u203a desktop list and modal stay within the viewport": 13,
  "Atlas 3D preview spacing and modal \u203a mobile species list uses page scroll instead of a clipped inner pane": 1,
  "Atlas 3D preview spacing and modal \u203a species modal uses one sheet scroll and equal 3D/Photo toggle at 360px": 13,
  "Atlas 3D preview spacing and modal \u203a species modal uses one sheet scroll and equal 3D/Photo toggle at 390px": 13,
  "Atlas field guide and globe jump \u203a desktop keeps the globe beside filters and hides the jump pill": 1,
  "Atlas field guide and globe jump \u203a info buttons, active strip, and sheet stay tappable at 390px": 8,
  "Atlas field guide and globe jump \u203a jump pill appears only past the globe on a phone and frames once": 9,
  "Atlas binder and life list \u203a binder view, card flip, and wild stamp stay usable on a phone": 12,
  "Atlas binder and life list \u203a binder view, card flip, and wild stamp stay usable on desktop": 10,
  "Birds Mode visuals \u203a 360px /birds stays proportional and can open a cutout-plate bird": 33,
  "Birds Mode visuals \u203a 390px /birds shows toucan 3D, Play Call, and no photo hint": 28,
  "Birds Mode visuals \u203a desktop /birds shows the specimen panel beside the globe": 16,
  "Google sign-in and guest play \u203a groups stay usable without a Google blocker at 1280": 1,
  "Google sign-in and guest play \u203a groups stay usable without a Google blocker at 360": 1,
  "Google sign-in and guest play \u203a groups stay usable without a Google blocker at 390": 1,
  "Google sign-in and guest play \u203a groups stay usable without a Google blocker at 768": 1,
  "Google sign-in and guest play \u203a profile Account and Data offers Google sign-in at 1280": 1,
  "Google sign-in and guest play \u203a profile Account and Data offers Google sign-in at 360": 1,
  "Google sign-in and guest play \u203a profile Account and Data offers Google sign-in at 390": 1,
  "Google sign-in and guest play \u203a profile Account and Data offers Google sign-in at 768": 1,
  "Google sign-in and guest play \u203a scorecard Google card at 1280": 6,
  "Google sign-in and guest play \u203a scorecard Google card at 360": 5,
  "Google sign-in and guest play \u203a scorecard Google card at 390": 7,
  "Google sign-in and guest play \u203a scorecard Google card at 768": 6,
  "Google sign-in and guest play \u203a profile stays guest-first at 1280": 1,
  "Google sign-in and guest play \u203a profile stays guest-first at 360": 1,
  "Google sign-in and guest play \u203a profile stays guest-first at 390": 1,
  "Google sign-in and guest play \u203a profile stays guest-first at 768": 1,
  "Google sign-in and guest play \u203a guest play stays open across core modes": 4,
  "profile customization and group management \u203a edits the Field Dossier and keeps Account and Data usable at 390px": 8,
  "profile customization and group management \u203a creates, edits, and deletes a group at 390px": 8,
  "Field Journal mobile drawer \u203a atlas and birds share the branded drawer at 360px": 20,
  "Field Journal mobile drawer \u203a atlas and birds share the branded drawer at 390px": 21,
  "Field Journal mobile drawer \u203a desktop TopNav stays a horizontal pill row": 1,
  "Pack cards mobile overflow / truncation / border clip \u203a home packs + paths heading @ 1280\u00d7800": 2,
  "Pack cards mobile overflow / truncation / border clip \u203a home packs + paths heading @ 360\u00d7780": 1,
  "Pack cards mobile overflow / truncation / border clip \u203a home packs + paths heading @ 390\u00d7844": 2,
  "Pack cards mobile overflow / truncation / border clip \u203a home packs + paths heading @ 402\u00d7874": 1,
  "Pack cards mobile overflow / truncation / border clip \u203a home packs + paths heading @ 768\u00d71024": 2,
  "Pack cards mobile overflow / truncation / border clip \u203a paths practice drills @ 1280\u00d7800": 1,
  "Pack cards mobile overflow / truncation / border clip \u203a paths practice drills @ 360\u00d7780": 1,
  "Pack cards mobile overflow / truncation / border clip \u203a paths practice drills @ 390\u00d7844": 1,
  "Pack cards mobile overflow / truncation / border clip \u203a paths practice drills @ 402\u00d7874": 1,
  "Pack cards mobile overflow / truncation / border clip \u203a paths practice drills @ 768\u00d71024": 1,
  "Paths mobile polish (Option A) \u203a zero truncation + layout @ 1280\u00d7800": 2,
  "Paths mobile polish (Option A) \u203a zero truncation + layout @ 360\u00d7780": 1,
  "Paths mobile polish (Option A) \u203a zero truncation + layout @ 390\u00d7844": 1,
  "Paths mobile polish (Option A) \u203a zero truncation + layout @ 402\u00d7874": 1,
  "Paths mobile polish (Option A) \u203a zero truncation + layout @ 768\u00d71024": 1,
  "Paths round layout (BIO-66) \u203a header, dossier/globe, and Field cues @ 1280\u00d7800": 42,
  "Paths round layout (BIO-66) \u203a header, dossier/globe, and Field cues @ 360\u00d7780": 33,
  "Paths round layout (BIO-66) \u203a header, dossier/globe, and Field cues @ 390\u00d7844": 42,
  "Paths round layout (BIO-66) \u203a header, dossier/globe, and Field cues @ 402\u00d7874": 42,
  "Paths round layout (BIO-66) \u203a header, dossier/globe, and Field cues @ 768\u00d71024": 41,
  "Wave 20 profile, header, and atlas UX \u203a atlas mobile globe keeps toggles and key below the canvas": 8,
  "Wave 20 profile, header, and atlas UX \u203a atlas species close stays compact": 1,
  "Wave 20 profile, header, and atlas UX \u203a empty profile stays honest on mobile": 1,
  "Wave 20 profile, header, and atlas UX \u203a legacy /stats redirects to /profile after the service worker is active": 1,
  "Wave 20 profile, header, and atlas UX \u203a mobile header uses a Play pill and hamburger": 2,
  "Wave 20 profile, header, and atlas UX \u203a populated profile shows real local scores": 1,
  "Wave 21 Learning Paths \u203a exam plates, unit plate, offline paths fallback": 3,
  "Wave 21 Learning Paths \u203a home card, profile certifications, storage isolation": 6,
  "Wave 21 Learning Paths \u203a hub and detail screenshots + overflow": 4,
  "Wave 21 Learning Paths \u203a session field rule, hint toggle, pin reveal": 28,
  "daily persistence \u203a finishing Daily 5 survives reload, home, and return to play": 60,
  "field scientist rankings \u203a rankings controls and honest offline state at 360": 1,
  "field scientist rankings \u203a rankings controls and honest offline state at 390": 2,
  "field scientist rankings \u203a rankings controls and honest offline state at desktop": 2,
  "globe horizon occlusion \u203a atlas dots stay on the facing hemisphere and hide after a 180\u00b0 spin": 9,
  "globe horizon occlusion \u203a play guess pin hides when the globe is spun to the far side": 12,
  "groups creation \u203a creates Field Crew, joins from another player key, and reports empty-name errors": 2,
  "groups creation \u203a creates a group, lands on its page, and rejects duplicates at 1280px": 3,
  "groups creation \u203a creates a group, lands on its page, and rejects duplicates at 360px": 2,
  "groups creation \u203a creates a group, lands on its page, and rejects duplicates at 390px": 1,
  "mobile /play UX \u203a 3D snow leopard fills the dossier then the globe": 3,
  "mobile /play UX \u203a Field Guide uses opaque header and footer that never cover scrolled rules": 19,
  "mobile /play UX \u203a Hints opens an opaque sheet that stays open and toggles closed": 39,
  "mobile /play UX \u203a MENU opens an opaque drawer that stays open and closes cleanly": 72,
  "mobile /play UX \u203a clean dock keeps one unobstructed prompt above Hints and Settings": 22,
  "mobile /play UX \u203a globe settings opens as an in-viewport opaque sheet": 60,
  "mobile /play UX \u203a photo species starts on a full-screen dossier then a huge globe": 6,
  "mobile /play UX \u203a species pill returns to the dossier without losing the round": 4,
  "mobile /play audio \u203a Birds mode Play Call starts without a rejected play promise": 2,
  "mobile /play audio \u203a bird mp3s serve audio/mpeg and 206 range responses": 10,
  "mobile /play audio \u203a pin drop runs without rejected play promises and Sound stays hidden": 6,
  "mobile UX polish \u203a dossier title hierarchy and slim 3D/Photo toggle": 1,
  "mobile UX polish \u203a peek Field note toggle fits inside sheet at 360px": 6,
  "mobile UX polish \u203a peek Field note toggle fits inside sheet at 390px": 4,
  "mobile UX polish \u203a peek Field note toggle fits inside sheet at 430px": 5,
  "mobile UX polish \u203a reveal sheet detents, whale shark copy, attribution clearance, and no hud scrim": 11,
  "opens /play?specimen=snow-leopard offline from a cached /play shell": 9,
  "out-of-range play dates show a friendly archive notice": 1,
  "play reveal and field note sheet \u203a This species reframes the camera and Hide forces clears the overlay": 13,
  "play reveal and field note sheet \u203a peek hit and miss reveals stay readable at 390x844": 12,
  "play reveal and field note sheet \u203a reveal sheet stays readable at 1280x800": 17,
  "play reveal and field note sheet \u203a reveal sheet stays readable at 360x740": 14,
  "play reveal and field note sheet \u203a reveal sheet stays readable at 390x844": 11,
  "play reveal and field note sheet \u203a reveal sheet stays readable at 402x874": 16,
  "play reveal and field note sheet \u203a reveal sheet stays readable at 768x1024": 11,
  "play reveal and field note sheet \u203a scrolling the field note does not move the globe camera": 14,
  "play reveal and field note sheet \u203a settings sheet exposes the Latitude guides toggle": 9,
  "plays Daily 5 offline after Download for Flight": 24,
  "profile archive calendar opens a past day and play shows the archive banner": 2,
  "BioConnections daily grid › plays, solves, and stays tappable at 360x780": 14,
  "BioConnections daily grid › plays, solves, and stays tappable at 390x844": 14,
  "BioConnections daily grid › plays, solves, and stays tappable at 390x680": 14,
  "BioConnections daily grid › plays, solves, and stays tappable at 1280x800": 16,
  "Relatives or Lookalikes face-off › plays a Daily 5 at 360px without overflow or dead cursors": 110,
  "Relatives or Lookalikes face-off › plays a Daily 5 at 390px without overflow or dead cursors": 110,
  "Relatives or Lookalikes face-off › plays a Daily 5 at 1280px without overflow or dead cursors": 115,
  "Relatives or Lookalikes face-off › home and footer link into the face-off": 10,
  "Relatives or Lookalikes face-off › explore full tree expands the verified ladder at 390px": 25,
  "Relatives or Lookalikes face-off › header help and spin both stay clear of names at 390 and 1280": 40,
  "Relatives or Lookalikes face-off › tablet 768px keeps the taxonomy reveal on screen": 20,
  "Relatives or Lookalikes face-off › relatives alias redirects to the existing cousins route": 8,
  "game UX polish › connections keeps progress, avoids double submit, and offers the next daily mode": 28,
  "game UX polish › cousins restores an in-progress daily face-off and shows a swivel hint": 70,
  "game UX polish › transect restores a locked round and keeps placement controls on screen": 24,
  "game UX polish › home hub reflects field-mode progress and desktop nav includes Relatives": 4,
  "Vertical Transect › slider, lock, reveal, pointer, and layout hold at 360px": 5,
  "Vertical Transect › slider, lock, reveal, pointer, and layout hold at 390px": 5,
  "Vertical Transect › slider, lock, reveal, pointer, and layout hold at 1280px": 5,
  "Vertical Transect › home and desktop nav expose a Transect entry": 10,
  "Vertical Transect › daily completion persists across reload": 15,
  "Why Here second beat › Beat 2 stays tappable and unclipped at 360x780": 95,
  "Why Here second beat › Beat 2 stays tappable and unclipped at 390x844": 75,
  "Why Here second beat › Beat 2 stays tappable and unclipped at 1280x800": 120,
  "Why Here second beat › tapping the correct driver earns Field Instinct and continues": 85,
  "Why Here second beat › wrong guess shows Good Guess and skip-to-reveal never blocks play": 80,
};

function testWeight(file, title) {
  if (TEST_WEIGHTS[title] != null) return TEST_WEIGHTS[title];
  if (/Paths round layout/.test(title)) return 55;
  if (/daily persistence/.test(title)) return 60;
  if (/Download for Flight/.test(title)) return 35;
  if (/security headers|CSP console/.test(title)) return 4;
  return 8;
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
