import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic auth checks for Next.js Proxy.
 *
 * Note: this runs inside the sandboxed preview environment, which cannot
 * reach supabase.co from the server — so we only inspect the session
 * cookies the browser client sets (no network round-trip). Real session
 * validation happens in the browser (AuthProvider) and in Postgres (RLS).
 */
export function handleAuthRoutes(request: NextRequest) {
  const hasSessionCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-"));

  const path = request.nextUrl.pathname;
  const isAuthPage = path === "/login" || path === "/signup";
  const isProtected =
    path.startsWith("/dashboard") || path.startsWith("/learn");

  if (!hasSessionCookie && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (hasSessionCookie && isAuthPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next({ request });
}
