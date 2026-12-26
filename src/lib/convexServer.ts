import { ConvexHttpClient } from "convex/browser";

/** Server Convex client that forwards the signed-in Convex Auth token when present. */
export async function createConvexServerClient(url: string): Promise<ConvexHttpClient> {
  const client = new ConvexHttpClient(url);
  try {
    const { convexAuthNextjsToken } = await import("@convex-dev/auth/nextjs/server");
    const token = await convexAuthNextjsToken();
    if (token) client.setAuth(token);
  } catch {
    // Guest requests and unit tests without Convex Auth cookies stay unsigned.
  }
  return client;
}
