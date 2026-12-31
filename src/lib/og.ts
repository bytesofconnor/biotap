export type OgPreviewKind = "daily" | "versus" | "home";

export type OgPreview = {
  kind: OgPreviewKind;
  title: string;
  subtitle: string;
  badge: string;
  scoreLabel: string | null;
};

export function parseOgSearchParams(searchParams: URLSearchParams): OgPreview {
  const kindParam = searchParams.get("kind");
  const kind: OgPreviewKind = kindParam === "versus" || kindParam === "daily" ? kindParam : "home";
  const puzzleRaw = searchParams.get("n") ?? searchParams.get("daily");
  const puzzle = puzzleRaw && /^\d{1,6}$/.test(puzzleRaw) ? puzzleRaw : null;
  const scoreRaw = searchParams.get("score");
  const scoreNumber = scoreRaw && /^\d{1,4}$/.test(scoreRaw) ? Number(scoreRaw) : null;
  const score = scoreNumber != null && scoreNumber >= 0 && scoreNumber <= 1000 ? String(scoreNumber) : null;

  if (kind === "versus") {
    return {
      kind,
      title: "Wallacea Versus",
      subtitle: "Same five species. Whose field sense holds?",
      badge: "VERSUS",
      scoreLabel: score ? `${score}` : null,
    };
  }

  if (kind === "daily" || puzzle) {
    return {
      kind: "daily",
      title: puzzle ? `Wallacea Daily #${puzzle}` : "Wallacea Daily 5",
      subtitle: "Five species. One living globe.",
      badge: "DAILY 5",
      scoreLabel: score ? `${score}` : null,
    };
  }

  return {
    kind: "home",
    title: "Wallacea",
    subtitle: "Daily natural science on a living globe.",
    badge: "FIELD ATLAS",
    scoreLabel: null,
  };
}

export function ogImagePath(preview: Partial<OgPreview> & { puzzleNumber?: number; score?: number } = {}): string {
  const params = new URLSearchParams();
  if (preview.kind) params.set("kind", preview.kind);
  if (preview.puzzleNumber != null) params.set("n", String(preview.puzzleNumber));
  if (preview.score != null) params.set("score", String(preview.score));
  const query = params.toString();
  return query ? `/api/og?${query}` : "/api/og";
}

export function biotapShareMetadata(options: {
  title: string;
  description: string;
  path: string;
  imagePath?: string;
}) {
  const image = options.imagePath ?? "/api/og";
  return {
    title: options.title,
    description: options.description,
    openGraph: {
      title: options.title,
      description: options.description,
      url: options.path,
      siteName: "Wallacea",
      type: "website" as const,
      images: [{ url: image, width: 1200, height: 630, alt: options.title }],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: options.title,
      description: options.description,
      images: [image],
    },
  };
}
