import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, decodeSession } from "@/lib/auth/session";
import { DASHBOARD_ROUTE, LOGIN_ROUTE } from "@/lib/routes";

/**
 * Route guard: every page needs a valid session except Log in. Without one, the
 * request is sent to Log in with `from` set so it can return afterwards.
 * Signed-in people who open Log in go to the Dashboard.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = decodeSession(request.cookies.get(SESSION_COOKIE)?.value);
  const isLogin = pathname === LOGIN_ROUTE;

  if (!session && !isLogin) {
    const url = new URL(LOGIN_ROUTE, request.url);
    if (pathname !== "/") url.searchParams.set("from", pathname + search);
    const res = NextResponse.redirect(url);
    // Drop a tampered or expired cookie.
    if (request.cookies.has(SESSION_COOKIE)) res.cookies.delete(SESSION_COOKIE);
    return res;
  }

  if (session && (isLogin || pathname === "/")) {
    return NextResponse.redirect(new URL(DASHBOARD_ROUTE, request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Everything but Next's own assets and static files (icons, images, fonts).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)"],
};
