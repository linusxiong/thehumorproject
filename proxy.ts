import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

const noStore = { "Cache-Control": "private, no-store" };

// Fetch Metadata resource isolation for every API route. Browsers label each request with Sec-Fetch-Site, so a call
// another site makes in the background (fetch, <img>, <script>, a cross-site form post) is refused before any session
// or database work. Same-origin calls, requests the user started (Sec-Fetch-Site: none), and top-level GET
// navigations still pass, including the OAuth redirects back to /api/auth. Clients that send no Fetch Metadata
// (older browsers, and servers such as Punchline Studio) pass on to the Route Handlers' own Origin and session checks.
function crossSiteApiRequest(request: NextRequest) {
  const site = request.headers.get("sec-fetch-site");
  if (!site || site === "same-origin" || site === "none") return false;
  const dest = request.headers.get("sec-fetch-dest");
  const navigation = request.headers.get("sec-fetch-mode") === "navigate" && request.method === "GET" && dest !== "object" && dest !== "embed";
  return !navigation;
}

// Optimistic gate for the whole admin area, including routes added later: without a session cookie,
// admin pages redirect to the admin sign-in page and admin APIs answer 401. This only reads the cookie;
// lib/admin.ts verifies the session and profiles.is_superadmin on every admin page and Route Handler.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/") && crossSiteApiRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." },
      { status: 403, headers: { ...noStore, Vary: "Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site" } });
  }
  const adminArea = /^\/(api\/)?admin(\/|$)/.test(pathname);
  if (!adminArea || pathname === "/admin/login" || getSessionCookie(request)) return NextResponse.next();
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Please sign in with Google." }, { status: 401, headers: noStore });
  }
  return NextResponse.redirect(new URL("/admin/login", request.url));
}

export const config = { matcher: ["/admin", "/admin/:path*", "/api/:path*"] };
