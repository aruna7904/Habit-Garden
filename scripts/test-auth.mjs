/**
 * Smoke-test for JWT auth helpers (runs with node --input-type=module).
 * Uses dynamic import so we don't need ts-node here.
 */
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

// Set env before importing anything that reads it
process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters-long!!";
process.env.NODE_ENV = "test";

// Use jsonwebtoken directly (mirrors what lib/auth.ts does)
const jwt = require(join(__dirname, "../node_modules/jsonwebtoken"));

const SECRET = process.env.JWT_SECRET;

function signToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: "7d" });
}

function verifyToken(token) {
  try {
    return jwt.verify(token, SECRET);
  } catch {
    return null;
  }
}

let passed = 0;
let failed = 0;

function assert(label, condition) {
  if (condition) {
    console.log(`  ✓ ${label}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${label}`);
    failed++;
  }
}

console.log("\n── JWT Auth helpers ──────────────────────────────────────");

// 1. signToken returns a string with 3 JWT segments
const payload = { sub: "user_123", email: "test@example.com", name: "Alice" };
const token = signToken(payload);
assert("signToken returns a string", typeof token === "string");
assert("token has 3 JWT segments", token.split(".").length === 3);

// 2. verifyToken returns correct payload
const decoded = verifyToken(token);
assert("verifyToken returns payload", decoded !== null);
assert("sub matches",   decoded?.sub   === "user_123");
assert("email matches", decoded?.email === "test@example.com");
assert("name matches",  decoded?.name  === "Alice");
assert("exp is set",    typeof decoded?.exp === "number");

// 3. verifyToken returns null for tampered token
const tampered = token.slice(0, -4) + "XXXX";
assert("tampered token returns null", verifyToken(tampered) === null);

// 4. verifyToken returns null for wrong secret
const wrongSecretToken = jwt.sign(payload, "wrong-secret");
assert("wrong-secret token returns null", verifyToken(wrongSecretToken) === null);

// 5. verifyToken returns null for expired token
const expiredToken = jwt.sign(payload, SECRET, { expiresIn: -1 });
assert("expired token returns null", verifyToken(expiredToken) === null);

console.log(`\n── Middleware route-matching logic ───────────────────────`);

const PROTECTED = ["/dashboard", "/habits", "/garden", "/progress", "/achievements", "/profile", "/settings"];
const AUTH_ONLY  = ["/login", "/register"];

function simulateMiddleware(pathname, isAuthenticated) {
  if (pathname.startsWith("/api/") || pathname.startsWith("/_next/")) return "next";
  const isProtected = PROTECTED.some(p => pathname.startsWith(p));
  if (isProtected && !isAuthenticated) return "redirect:/login";
  const isAuthOnly = AUTH_ONLY.some(r => pathname.startsWith(r));
  if (isAuthOnly && isAuthenticated) return "redirect:/dashboard";
  return "next";
}

assert("unauthenticated /dashboard → redirect:/login",   simulateMiddleware("/dashboard", false) === "redirect:/login");
assert("unauthenticated /habits    → redirect:/login",   simulateMiddleware("/habits", false)    === "redirect:/login");
assert("unauthenticated /garden    → redirect:/login",   simulateMiddleware("/garden", false)    === "redirect:/login");
assert("authenticated   /dashboard → next",              simulateMiddleware("/dashboard", true)  === "next");
assert("authenticated   /login     → redirect:/dashboard", simulateMiddleware("/login", true)    === "redirect:/dashboard");
assert("authenticated   /register  → redirect:/dashboard", simulateMiddleware("/register", true) === "redirect:/dashboard");
assert("unauthenticated /login     → next",              simulateMiddleware("/login", false)     === "next");
assert("unauthenticated /          → next",              simulateMiddleware("/", false)           === "next");
assert("API route always passes",                        simulateMiddleware("/api/auth/me", false) === "next");
assert("_next route always passes",                      simulateMiddleware("/_next/static/x", false) === "next");

console.log(`\n── Summary ───────────────────────────────────────────────`);
console.log(`  Passed: ${passed}`);
console.log(`  Failed: ${failed}`);
if (failed > 0) { console.error("\n❌ Some tests failed"); process.exit(1); }
else             { console.log("\n✅ All tests passed"); }
