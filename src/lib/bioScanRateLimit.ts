const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 16;

type Bucket = number[];

const buckets = new Map<string, Bucket>();

export function clientIpFromRequest(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function takeBioScanRateLimit(ip: string, now = Date.now()): { ok: true } | { ok: false; retryAfterSec: number } {
  const windowStart = now - WINDOW_MS;
  const recent = (buckets.get(ip) ?? []).filter((stamp) => stamp > windowStart);
  if (recent.length >= MAX_REQUESTS) {
    buckets.set(ip, recent);
    const retryAfterSec = Math.max(1, Math.ceil((recent[0]! + WINDOW_MS - now) / 1000));
    return { ok: false, retryAfterSec };
  }
  recent.push(now);
  buckets.set(ip, recent);
  return { ok: true };
}

export function resetBioScanRateLimitForTests(): void {
  buckets.clear();
}
