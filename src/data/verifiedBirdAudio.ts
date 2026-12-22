import raw from "./verified-bird-audio.json";

export type VerifiedBirdAlternate = {
  source: string;
  title?: string;
  audioUrl: string;
  license?: string;
  recordist?: string;
  location?: string | null;
  durationSec?: number;
  attributionUrl?: string;
};

export type VerifiedBirdAudio = {
  id: string;
  commonName: string;
  scientificName: string;
  originWave?: string;
  source?: string | null;
  audioUrl: string | null;
  recordist?: string | null;
  location?: string | null;
  license?: string | null;
  licenseCode?: string | null;
  attributionUrl?: string | null;
  mimeType?: string | null;
  codec?: string | null;
  corsAllowOrigin?: string | null;
  fallbackOnly: boolean;
  fallbackReason?: string;
  creditLine?: string | null;
  durationSec?: number | null;
  bytes?: number | null;
  alternates?: VerifiedBirdAlternate[];
};

export const VERIFIED_BIRD_AUDIO = raw as unknown as Record<string, VerifiedBirdAudio>;

export const SYNTH_FIELD_SKETCH_CAPTION = "Synthesized field sketch";

export function getVerifiedBirdAudio(speciesId: string): VerifiedBirdAudio | undefined {
  return VERIFIED_BIRD_AUDIO[speciesId];
}

export function listVerifiedBirdAudio(): VerifiedBirdAudio[] {
  return Object.values(VERIFIED_BIRD_AUDIO);
}

export function verifiedRecordingCount(): number {
  return listVerifiedBirdAudio().filter((entry) => !entry.fallbackOnly && Boolean(entry.audioUrl)).length;
}

export function fallbackOnlyCount(): number {
  return listVerifiedBirdAudio().filter((entry) => entry.fallbackOnly).length;
}

export function isOggRecording(entry: Pick<VerifiedBirdAudio, "mimeType" | "codec" | "audioUrl">): boolean {
  const mime = entry.mimeType ?? "";
  const codec = entry.codec ?? "";
  const url = entry.audioUrl ?? "";
  return mime.includes("ogg") || codec === "vorbis" || url.endsWith(".ogg");
}

export function isWavRecording(entry: Pick<VerifiedBirdAudio, "mimeType" | "codec" | "audioUrl">): boolean {
  const mime = entry.mimeType ?? "";
  const codec = entry.codec ?? "";
  const url = entry.audioUrl ?? "";
  return mime.includes("wav") || codec === "wav" || url.includes(".wav");
}

const ALLOWED_AUDIO_URLS = new Set<string>();
for (const entry of listVerifiedBirdAudio()) {
  if (entry.audioUrl) ALLOWED_AUDIO_URLS.add(entry.audioUrl);
  for (const alternate of entry.alternates ?? []) {
    if (alternate.audioUrl) ALLOWED_AUDIO_URLS.add(alternate.audioUrl);
  }
}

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
    const entry = getVerifiedBirdAudio(speciesId);
    if (!entry || entry.fallbackOnly) return null;
    if (url) {
      const belongs =
        entry.audioUrl === url || (entry.alternates ?? []).some((alternate) => alternate.audioUrl === url);
      return belongs && isAllowlistedAudioUrl(url) ? url : null;
    }
    return entry.audioUrl && isAllowlistedAudioUrl(entry.audioUrl) ? entry.audioUrl : null;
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
  if (!entry || entry.fallbackOnly || !entry.audioUrl || !entry.creditLine) return [];
  const primary = {
    url: entry.audioUrl,
    mimeType: entry.mimeType ?? null,
    codec: entry.codec ?? null,
    creditLine: entry.creditLine,
    attributionUrl: entry.attributionUrl ?? null,
  };
  const alternates = (entry.alternates ?? [])
    .filter((alternate) => Boolean(alternate.audioUrl))
    .map((alternate) => ({
      url: alternate.audioUrl,
      mimeType: alternate.audioUrl.includes(".ogg")
        ? "application/ogg"
        : alternate.audioUrl.includes(".wav")
          ? "audio/wav"
          : alternate.audioUrl.includes(".m4a")
            ? "audio/mp4"
            : "audio/mpeg",
      codec: alternate.audioUrl.includes(".ogg") ? "vorbis" : null,
      creditLine:
        alternate.recordist && alternate.location && alternate.license
          ? `Field recording · ${alternate.recordist} · ${alternate.location} (${alternate.license})`
          : entry.creditLine ?? SYNTH_FIELD_SKETCH_CAPTION,
      attributionUrl: alternate.attributionUrl ?? entry.attributionUrl ?? null,
    }));
  return [primary, ...alternates];
}
