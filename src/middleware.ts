import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PRIVATE_PAGE_PREFIXES = ["/admin", "/auth", "/cart", "/checkout", "/orders"];
const PUBLIC_CACHEABLE_API_PREFIXES = ["/api/drinks"];

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const { pathname } = request.nextUrl;

  // Private/user-specific pages must never be cached.
  if (PRIVATE_PAGE_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    response.headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate");
    return response;
  }

  // API routes: default to no-store, except explicitly cacheable public endpoints.
  if (pathname.startsWith("/api/")) {
    const isPublicCacheable = PUBLIC_CACHEABLE_API_PREFIXES.some(
      (p) => pathname === p || pathname.startsWith(p + "/")
    );
    if (!isPublicCacheable) {
      response.headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate");
    }
    return response;
  }

  return response;
}

export const config = {
  // Skip Next internals and static assets (images/fonts/files) so middleware
  // doesn't add latency to asset delivery.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|css|js|map|woff|woff2|ttf)$).*)",
  ],
};
