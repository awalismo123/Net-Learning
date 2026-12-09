import type { NextRequest } from "next/server";
import { handleAuthRoutes } from "@/lib/supabase/proxy";

/**
 * Next.js Proxy (formerly middleware): optimistic auth redirects based on
 * the Supabase session cookies set by the browser client.
 */
export function proxy(request: NextRequest) {
  return handleAuthRoutes(request);
}

export const config = {
  matcher: [
    /*
     * Run on all routes except static assets and images.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
