import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface JwtPayload {
  sub: string;   // user id
  email: string;
  name: string;
  iat?: number;
  exp?: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const COOKIE_NAME = "hg_token";
const JWT_EXPIRY  = "7d";

function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET environment variable is not set");
  return new TextEncoder().encode(secret);
}

// ─── Token helpers ────────────────────────────────────────────────────────────

/**
 * Sign a JWT for the given user payload (Edge + Node compatible via jose).
 */
export async function signToken(
  payload: Omit<JwtPayload, "iat" | "exp">
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRY)
    .sign(getSecret());
}

/**
 * Verify and decode a JWT string.
 * Returns the decoded payload or null if invalid / expired.
 */
export async function verifyToken(token: string): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as unknown as JwtPayload;
  } catch {
    return null;
  }
}

/**
 * Synchronous token verification for use in middleware (Edge runtime).
 * Uses the same jose library — returns null on any failure.
 */
export async function verifyTokenEdge(token: string): Promise<JwtPayload | null> {
  return verifyToken(token);
}

// ─── Cookie helpers ───────────────────────────────────────────────────────────

/**
 * Build the Set-Cookie header string with httpOnly / SameSite flags.
 */
export function buildSetCookieHeader(token: string): string {
  const maxAge = 60 * 60 * 24 * 7; // 7 days
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

/**
 * Build a cookie string that clears the auth cookie.
 */
export function buildClearCookieHeader(): string {
  return `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
}

/**
 * Read the JWT from the Next.js cookies() store (Server Components / Actions).
 */
export async function getAuthUserFromCookies(): Promise<JwtPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

/**
 * Read the JWT from a NextRequest cookie (API route handlers).
 */
export async function getAuthUserFromRequest(
  req: NextRequest
): Promise<JwtPayload | null> {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}
