import { convexAuthNextjsMiddleware } from "@convex-dev/auth/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

const authProxy = process.env.NEXT_PUBLIC_CONVEX_URL ? convexAuthNextjsMiddleware() : null;

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  if (!authProxy) return NextResponse.next();
  return authProxy(request, event);
}

export const config = {
  matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"],
};
