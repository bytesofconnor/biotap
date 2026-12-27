/** Live production origin used when a share is formatted off-window. */
export const LIVE_SITE_ORIGIN = "https://biotap-zeta.vercel.app";
export const LIVE_SITE_HOST = "biotap-zeta.vercel.app";

export function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

export function hostFromOrigin(origin: string): string {
  try {
    return new URL(origin).host || LIVE_SITE_HOST;
  } catch {
    return LIVE_SITE_HOST;
  }
}

/**
 * Public site origin for share cards, OG stamps, and captions.
 * Prefers NEXT_PUBLIC_SITE_URL, then an explicit origin, then the live host.
 */
export function resolvePublicSiteOrigin(explicit?: string | null): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const raw = (explicit?.trim() || fromEnv || LIVE_SITE_ORIGIN).trim();
  try {
    const url = new URL(raw.includes("://") ? raw : `https://${raw}`);
    if (url.protocol !== "http:" && url.protocol !== "https:") return LIVE_SITE_ORIGIN;
    return stripTrailingSlash(url.origin);
  } catch {
    return LIVE_SITE_ORIGIN;
  }
}

export function resolvePublicSiteHost(explicit?: string | null): string {
  return hostFromOrigin(resolvePublicSiteOrigin(explicit));
}

export function originFromRequest(request: Request): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (fromEnv) return resolvePublicSiteOrigin(fromEnv);
  try {
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = forwardedHost || request.headers.get("host")?.trim();
    const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const url = new URL(request.url);
    const protocol = forwardedProto || url.protocol.replace(":", "") || "https";
    if (host) return resolvePublicSiteOrigin(`${protocol}://${host}`);
    if (url.origin && url.origin !== "null") return resolvePublicSiteOrigin(url.origin);
  } catch {
    // Fall through to the configured public origin.
  }
  return resolvePublicSiteOrigin();
}
