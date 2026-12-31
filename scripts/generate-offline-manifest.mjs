import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const PUBLIC = join(ROOT, "public");
const NEXT_STATIC = join(ROOT, ".next", "static");

function walk(dir, files = []) {
  if (!existsSync(dir)) return files;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) walk(full, files);
    else files.push(full);
  }
  return files;
}

function toPublicUrl(file) {
  return `/${relative(PUBLIC, file).split("\\").join("/")}`;
}

function collectPhotoUrls() {
  const urls = new Set();
  const polishPath = join(ROOT, "src/data/wave18-polish.json");
  if (existsSync(polishPath)) {
    const polish = JSON.parse(readFileSync(polishPath, "utf8"));
    for (const patch of Object.values(polish.species ?? {})) {
      if (patch.photoThumbUrl) urls.add(patch.photoThumbUrl);
    }
  }
  for (const file of walk(join(ROOT, "src/data"))) {
    if (!file.endsWith(".json") && !file.endsWith(".ts")) continue;
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(/"photoThumbUrl":\s*"([^"]+)"/g)) {
      urls.add(match[1]);
    }
  }
  return [...urls];
}

/** Keep SW install fast: only precache the original pilot GLBs. Runtime cache-first covers the rest. */
const INSTALL_MODEL_FILES = new Set([
  "snow-leopard.b5bf423f.glb",
  "arctic-fox.4b671ab5.glb",
  "capybara.2c89541f.glb",
  "bald-eagle.feee6331.glb",
]);

const publicFiles = walk(PUBLIC).filter((file) => !file.endsWith(".map"));
const tiles = publicFiles.filter((file) => file.includes(`${join("offline-tiles")}`)).map(toPublicUrl);
const allModels = publicFiles
  .filter((file) => file.includes(`${join("models")}`) && file.endsWith(".glb"))
  .map(toPublicUrl)
  .sort();
const allCutouts = publicFiles
  .filter((file) => file.includes(`${join("cutouts")}`) && file.endsWith(".webp"))
  .map(toPublicUrl)
  .sort();
const models = allModels.filter((url) => INSTALL_MODEL_FILES.has(url.slice("/models/".length)));
const audio = publicFiles.filter((file) => file.includes(`${join("audio")}`) && file.endsWith(".mp3")).map(toPublicUrl);
const icons = publicFiles
  .filter((file) => /(?:^|\/)(?:icons\/|icon-|apple-touch-icon|biotap-mark|wallacea-mark|favicon)/.test(toPublicUrl(file)))
  .map(toPublicUrl);
function collectNextStaticUrls() {
  const urls = new Set();
  const roots = [NEXT_STATIC, join(ROOT, ".next", "standalone", ".next", "static")];
  for (const root of roots) {
    for (const file of walk(root)) {
      if (file.endsWith(".map")) continue;
      urls.add(`/_next/static/${relative(root, file).split("\\").join("/")}`);
    }
  }
  const scanFiles = [...walk(join(ROOT, ".next", "server")), ...roots.flatMap((root) => walk(root))];
  for (const file of scanFiles) {
    if (!/\.(html|rsc|json|js|css)$/.test(file)) continue;
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(/\/_next\/static\/[^"'\\\s>]+/g)) {
      urls.add(match[0].replace(/\\+$/, ""));
    }
    for (const match of text.matchAll(/static\/(?:immutable\/)?(?:chunks|media|css)\/[^"'\\\s>]+/g)) {
      urls.add(`/_next/${match[0].replace(/\\+$/, "")}`);
    }
  }
  return [...urls];
}

const nextStatic = collectNextStaticUrls();
const photos = collectPhotoUrls();

const shell = [
  "/",
  "/play",
  "/play/daily",
  "/play/daily?mode=endless",
  "/play/daily?mode=birds",
  "/paths",
  "/paths/islands-life-cut-off-by-sea",
  "/paths/exam/easy",
  "/paths/exam/medium",
  "/paths/exam/hard",
  "/atlas",
  "/scan",
  "/why",
  "/profile",
  "/stats",
  "/archive",
  "/groups",
  "/birds",
  "/connections",
  "/transect",
  "/transect?mode=practice",
  "/cousins",
  "/rankings",
  "/versus",
  "/manifest.webmanifest",
  "/offline-manifest.json",
  "/maplibre-gl-worker.mjs",
];

const assets = [...new Set([...shell, ...nextStatic, ...models, ...audio, ...icons, "/data/earth-forces.geojson"])];

const manifest = {
  generatedAt: new Date().toISOString(),
  version: "v1",
  shell,
  assets,
  tiles,
  models,
  /** Full on-disk roster for intentional flight-pack downloads (not SW install). */
  modelsAvailable: allModels,
  cutoutsAvailable: allCutouts,
  audio,
  photos,
  nextStatic,
  counts: {
    shell: shell.length,
    assets: assets.length,
    tiles: tiles.length,
    models: models.length,
    modelsAvailable: allModels.length,
    cutoutsAvailable: allCutouts.length,
    audio: audio.length,
    photos: photos.length,
    nextStatic: nextStatic.length,
    total: new Set([...assets, ...tiles, ...photos]).size,
  },
};

mkdirSync(PUBLIC, { recursive: true });
writeFileSync(join(PUBLIC, "offline-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(
  `offline-manifest: ${manifest.counts.total} urls (${manifest.counts.tiles} tiles, ${manifest.counts.models} install models / ${manifest.counts.modelsAvailable} available, ${manifest.counts.photos} photos, ${manifest.counts.nextStatic} chunks)`,
);
