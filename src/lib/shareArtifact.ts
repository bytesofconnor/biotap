export type ShareArtifactOutcome = "shared" | "copied" | "saved" | "hint" | "aborted" | "failed";

export function isAppleWebKit(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const iOS =
    /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const iOSBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  const safariDesktop =
    /Macintosh/.test(ua) &&
    /Safari/.test(ua) &&
    /AppleWebKit/.test(ua) &&
    !/Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS/.test(ua);
  return iOS || iOSBrowser || safariDesktop;
}

export function canShareFiles(file: File | null | undefined): boolean {
  if (!file || typeof navigator === "undefined" || typeof navigator.canShare !== "function") return false;
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export async function fetchSharePngFile(url: string, filename: string): Promise<File> {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error("Share card unavailable");
  const blob = await response.blob();
  if (blob.size < 800) throw new Error("Share card was empty");
  const type = blob.type || "image/png";
  return new File([blob], filename, { type });
}

export function downloadShareFile(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Must be invoked synchronously from a click handler so iOS keeps the user-gesture token.
 */
export function sharePrefetchedFile(options: {
  file: File | null;
  title: string;
  text: string;
}): Promise<ShareArtifactOutcome> | ShareArtifactOutcome {
  const { file, title, text } = options;
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    if (file && canShareFiles(file)) {
      return navigator
        .share({ files: [file], title, text })
        .then(() => "shared" as const)
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") return "aborted" as const;
          return "failed" as const;
        });
    }
    return navigator
      .share({ title, text })
      .then(() => "shared" as const)
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return "aborted" as const;
        return "failed" as const;
      });
  }
  return "hint";
}
