const SAFE_PROTOCOLS = new Set(["https:"]);

export function safeExternalHref(value: string | null | undefined): string | null {
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (!SAFE_PROTOCOLS.has(parsed.protocol)) return null;
    if (parsed.username || parsed.password) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function safeImageSrc(value: string | null | undefined): string | null {
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  return safeExternalHref(trimmed);
}

export function safeModelSrc(value: string | null | undefined): string | null {
  const src = safeImageSrc(value);
  if (!src) return null;
  if (!src.startsWith("/models/") || src.includes("..") || src.includes("\\") || !src.endsWith(".glb")) {
    return null;
  }
  return src;
}
