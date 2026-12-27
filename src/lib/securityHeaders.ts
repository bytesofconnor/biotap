const PHOTO_HOSTS = [
  "https://thumb.wikimedia.org",
  "https://upload.wikimedia.org",
  "https://inaturalist-open-data.s3.amazonaws.com",
  "https://static.inaturalist.org",
] as const;

const TILE_HOSTS = ["https://server.arcgisonline.com", "https://tiles.maps.eox.at"] as const;

const CONVEX_CONNECT = [
  "https://*.convex.cloud",
  "wss://*.convex.cloud",
  "https://*.convex.site",
  "wss://*.convex.site",
] as const;

export const HSTS_VALUE = "max-age=63072000; includeSubDomains; preload";

export const PERMISSIONS_POLICY_VALUE = [
  "accelerometer=()",
  "autoplay=(self)",
  "camera=(self)",
  "display-capture=()",
  "encrypted-media=()",
  "fullscreen=(self)",
  "geolocation=()",
  "gyroscope=()",
  "magnetometer=()",
  "microphone=()",
  "midi=()",
  "payment=()",
  "picture-in-picture=()",
  "usb=()",
  "xr-spatial-tracking=()",
].join(", ");

export type SecurityHeader = { key: string; value: string };

export function buildContentSecurityPolicy(options: { isDev?: boolean } = {}): string {
  const isDev = options.isDev ?? process.env.NODE_ENV === "development";
  const scriptSrc = ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'", ...(isDev ? ["'unsafe-eval'"] : [])];
  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' blob: data: ${PHOTO_HOSTS.join(" ")} ${TILE_HOSTS.join(" ")}`,
    "font-src 'self'",
    `connect-src 'self' blob: data: ${CONVEX_CONNECT.join(" ")} ${PHOTO_HOSTS.join(" ")} ${TILE_HOSTS.join(" ")}`,
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "child-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "frame-src 'none'",
  ];
  return directives.join("; ");
}

export function buildSecurityHeaders(options: { isDev?: boolean } = {}): SecurityHeader[] {
  return [
    { key: "Strict-Transport-Security", value: HSTS_VALUE },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: PERMISSIONS_POLICY_VALUE },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    { key: "X-DNS-Prefetch-Control", value: "off" },
    { key: "Content-Security-Policy", value: buildContentSecurityPolicy(options) },
  ];
}

export const REQUIRED_SECURITY_HEADER_KEYS = [
  "strict-transport-security",
  "x-content-type-options",
  "x-frame-options",
  "referrer-policy",
  "permissions-policy",
  "cross-origin-opener-policy",
  "content-security-policy",
] as const;
