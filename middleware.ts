import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

// ─── Route groups ─────────────────────────────────────────────────────────────

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/habits",
  "/garden",
  "/progress",
  "/achievements",
  "/profile",
  "/settings",
];

const AUTH_ONLY_ROUTES = ["/login", "/register"];

// ─── Middleware ───────────────────────────────────────────────────────────────

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Skip API routes and Next.js internals
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/favicon")
  ) {
    return NextResponse.next();
  }

  // Verify the JWT using jose (Edge-compatible)
  const token = req.cookies.get("hg_token")?.value ?? "";
  let isAuthenticated = false;

  if (token) {
    try {
      const secret = new TextEncoder().encode(process.env.JWT_SECRET ?? "");
      await jwtVerify(token, secret);
      isAuthenticated = true;
    } catch {
      // Invalid / expired token — treat as unauthenticated
      isAuthenticated = false;
    }
  }

  // ── Redirect unauthenticated users away from protected pages ────────────────
  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
  if (isProtected && !isAuthenticated) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // ── Redirect authenticated users away from /login and /register ─────────────
  const isAuthOnly = AUTH_ONLY_ROUTES.some((r) => pathname.startsWith(r));
  if (isAuthOnly && isAuthenticated) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
