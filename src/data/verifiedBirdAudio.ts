import manifest from "./bird-audio-manifest.json";
import { sanitizeSpoilerText } from "@/domain/spoiler";

export type BirdAudioManifestEntry = {
  speciesId: string;
  commonName: string;
  scientificName: string;
  recordist: string;
  location: string | null;
  license: string;
  attributionUrl: string;
  sourceUrl?: string;
  localPath: string;
  durationSec?: number;
  sizeBytes?: number;
};

type BirdAudioManifest = {
  verifiedCount: number;
  birds: BirdAudioManifestEntry[];
  excludedFromBirdsMode: string[];
};

const MANIFEST = manifest as BirdAudioManifest;

export type VerifiedBirdAudio = {
  id: string;
  commonName: string;
  scientificName: string;
  audioUrl: string | null;
  localPath: string | null;
  recordist?: string | null;
  location?: string | null;
  license?: string | null;
  attributionUrl?: string | null;
  mimeType?: string | null;
  fallbackOnly: boolean;
  fallbackReason?: string;
  creditLine?: string | null;
  durationSec?: number | null;
  bytes?: number | null;
};

function spoilerSafeRecordist(recordist: string): string {
  const cleaned = sanitizeSpoilerText(recordist)
    .replace(/\(\s*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return cleaned || "Field recordist";
}

function creditLineFor(entry: BirdAudioManifestEntry): string {
  const location = entry.location?.trim() || "location not stated";
  return `Field recording · ${spoilerSafeRecordist(entry.recordist)} · ${location} (${entry.license})`;
}

export const VERIFIED_BIRD_AUDIO: Record<string, VerifiedBirdAudio> = Object.fromEntries(
  MANIFEST.birds.map((entry) => [
    entry.speciesId,
    {
      id: entry.speciesId,
      commonName: entry.commonName,
      scientificName: entry.scientificName,
      audioUrl: entry.localPath,
      localPath: entry.localPath,
      recordist: entry.recordist,
      location: entry.location,
      license: entry.license,
      attributionUrl: entry.attributionUrl,
      mimeType: "audio/mpeg",
      fallbackOnly: false,
      creditLine: creditLineFor(entry),
      durationSec: entry.durationSec ?? null,
      bytes: entry.sizeBytes ?? null,
    } satisfies VerifiedBirdAudio,
  ]),
);

export const EXCLUDED_FROM_BIRDS_MODE = MANIFEST.excludedFromBirdsMode;

export const SYNTH_FIELD_SKETCH_CAPTION = "Synthesized field sketch";

export function getVerifiedBirdAudio(speciesId: string): VerifiedBirdAudio | undefined {
  return VERIFIED_BIRD_AUDIO[speciesId];
}

export function listVerifiedBirdAudio(): VerifiedBirdAudio[] {
  return Object.values(VERIFIED_BIRD_AUDIO);
}

export function verifiedRecordingCount(): number {
  return listVerifiedBirdAudio().filter((entry) => !entry.fallbackOnly && Boolean(entry.localPath)).length;
}

export function fallbackOnlyCount(): number {
  return listVerifiedBirdAudio().filter((entry) => entry.fallbackOnly).length;
}

export function localBirdAudioPath(speciesId: string): string | null {
  const entry = getVerifiedBirdAudio(speciesId);
  if (!entry || entry.fallbackOnly || !entry.localPath) return null;
  return entry.localPath;
}

export function hasBirdModeRecording(speciesId: string): boolean {
  return Boolean(localBirdAudioPath(speciesId));
}

export function isOggRecording(entry: Pick<VerifiedBirdAudio, "mimeType" | "audioUrl">): boolean {
  const mime = entry.mimeType ?? "";
  const url = entry.audioUrl ?? "";
  return mime.includes("ogg") || url.endsWith(".ogg");
}

export function isWavRecording(entry: Pick<VerifiedBirdAudio, "mimeType" | "audioUrl">): boolean {
  const mime = entry.mimeType ?? "";
  const url = entry.audioUrl ?? "";
  return mime.includes("wav") || url.includes(".wav");
}

const ALLOWED_AUDIO_URLS = new Set<string>(
  listVerifiedBirdAudio()
    .map((entry) => entry.localPath)
    .filter((path): path is string => Boolean(path)),
);

export function isAllowlistedAudioUrl(url: string): boolean {
  return ALLOWED_AUDIO_URLS.has(url);
}

export function allowlistedAudioUrls(): string[] {
  return [...ALLOWED_AUDIO_URLS];
}

export function resolveAllowlistedAudioUrl(options: {
  speciesId?: string | null;
  url?: string | null;
}): string | null {
  const speciesId = options.speciesId?.trim() || null;
  const url = options.url?.trim() || null;

  if (speciesId) {
    const localPath = localBirdAudioPath(speciesId);
    if (!localPath) return null;
    if (url && url !== localPath) return null;
    return localPath;
  }

  if (url && isAllowlistedAudioUrl(url)) return url;
  return null;
}

export function proxiedAudioUrl(speciesId: string, sourceUrl?: string): string {
  const params = new URLSearchParams({ speciesId });
  if (sourceUrl) params.set("url", sourceUrl);
  return `/api/audio-proxy?${params.toString()}`;
}

export function playbackCandidates(speciesId: string): Array<{
  url: string;
  mimeType: string | null;
  codec: string | null;
  creditLine: string;
  attributionUrl: string | null;
}> {
  const entry = getVerifiedBirdAudio(speciesId);
  if (!entry || entry.fallbackOnly || !entry.localPath || !entry.creditLine) return [];
  return [
    {
      url: entry.localPath,
      mimeType: "audio/mpeg",
      codec: "mp3",
      creditLine: entry.creditLine,
      attributionUrl: entry.attributionUrl ?? null,
    },
  ];
}
