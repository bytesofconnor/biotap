import { convexConfigured } from "@/lib/storage";

export function liveConvexReadable(): boolean {
  if (!convexConfigured()) return false;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
  if (typeof document !== "undefined" && document.hidden) return false;
  return true;
}
